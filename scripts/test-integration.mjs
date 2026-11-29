// Local-only isolated runtime. Later labs add migration/fixture setup here after approval.
import {spawn} from 'node:child_process';
import {mkdtemp, rm, cp, symlink, readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {resolve, join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
const root = process.cwd();
const temp = await mkdtemp(join(root,'.integration-'));
let worker;
try {
  for (const name of ['src','public','migrations','sql']) await cp(join(root,name),join(temp,name),{recursive:true});
  await symlink(join(root,'node_modules'),join(temp,'node_modules'),process.platform === 'win32' ? 'junction' : 'dir');
  // A fixed, local-only config: never inherit remote resources or .dev.vars.
  // Extend explicitly in later labs with local-only bindings and isolated fixture migrations.
  const config = JSON.parse(await readFile(join(root,'wrangler.jsonc'),'utf8'));
  const local = {name:'bookstore-integration',main:'src/index.ts',compatibility_date:config.compatibility_date,assets:config.assets,d1_databases:[{binding:'DB',database_name:'bookstore-test',database_id:'00000000-0000-0000-0000-000000000001',migrations_dir:'migrations'}],vars:{WRITES_ENABLED:'false'}};
  await writeFile(join(temp,'wrangler.json'),JSON.stringify(local));

  const env = {...process.env, CI:'true', WRANGLER_SEND_METRICS:'false'};
  const wranglerBin = resolve('node_modules/wrangler/bin/wrangler.js');

  // Apply migrations and seed data to isolated test database
  await new Promise((res, rej) => {
    const mig = spawn(process.execPath, [wranglerBin, 'd1', 'migrations', 'apply', 'bookstore-test', '--local', '--config', 'wrangler.json', '--persist-to', join(temp, 'state')], {cwd: temp, env, stdio: 'ignore'});
    mig.on('exit', code => code === 0 ? res() : rej(new Error(`Migration failed with code ${code}`)));
  });
  await new Promise((res, rej) => {
    const seed = spawn(process.execPath, [wranglerBin, 'd1', 'execute', 'bookstore-test', '--local', '--file', 'sql/seed.sql', '--config', 'wrangler.json', '--persist-to', join(temp, 'state')], {cwd: temp, env, stdio: 'ignore'});
    seed.on('exit', code => code === 0 ? res() : rej(new Error(`Seed failed with code ${code}`)));
  });

  const server = createServer();
  await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res);});
  const port = server.address().port;
  await new Promise(res=>server.close(res));
  const url = `http://127.0.0.1:${port}`;
  worker = spawn(process.execPath,[wranglerBin,'dev','--local','--config','wrangler.json','--ip','127.0.0.1','--port',String(port),'--persist-to',join(temp,'state')],{cwd:temp,env,stdio:'inherit'});
  let ready=false;
  for(let i=0;i<120;i++) {
    if(worker.exitCode!==null) break;
    try {if((await fetch(`${url}/api/health`,{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}} catch {}
    await sleep(500);
  }
  if(!ready) throw new Error('Local Worker did not start or D1 health failed');
  const tests = spawn(process.execPath,[resolve('node_modules/vitest/vitest.mjs'),'run','--config','vitest.integration.config.ts'],{cwd:root,env:{...env,TEST_BASE_URL:url},stdio:'inherit'});
  const code=await new Promise((res,rej)=>{tests.once('error',rej);tests.once('exit',res);});
  if(code!==0) process.exitCode=1;
} finally {
  if(worker && worker.exitCode===null) {worker.kill(); await Promise.race([new Promise(res=>worker.once('exit',res)),sleep(2500)]);}
  await rm(temp,{recursive:true,force:true,maxRetries:3,retryDelay:200});
}
