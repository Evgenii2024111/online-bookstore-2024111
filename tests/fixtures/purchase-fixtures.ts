import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect } from "vitest";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";
import worker from "../../src/index";
import type { Purchase } from "../../src/services/purchase";

const root = resolve(process.cwd());

async function applySqlFile(db: D1Database, relPath: string) {
  const raw = readFileSync(join(root, relPath), "utf8").replace(/^PRAGMA .*$/gm, "");
  const statements = unstable_splitSqlQuery(raw);
  for (const stmt of statements) {
    if (stmt.trim()) {
      await db.prepare(stmt).run();
    }
  }
}

export type LocalFixture = {
  db: D1Database;
  bookId: number;
  customerA: number;
  customerB: number;
  writesEnabled: boolean;
  setWritesEnabled: (enabled: boolean) => void;
  resetStock: (stock: number, priceCents?: number) => Promise<void>;
  fetch: (path: string, init?: RequestInit, extraEnv?: Record<string, unknown>) => Promise<Response>;
  postOrder: (input: Purchase) => Promise<Response>;
  assertDatabaseState: (
    bookId: number,
    requestKeys: string[],
    expected: {
      stock: number;
      orders: number;
      items: number;
      events: number;
    }
  ) => Promise<void>;
  dispose: () => Promise<void>;
};

export async function createFreshLocalFixture(options?: {
  stock?: number;
  priceCents?: number;
  writesEnabled?: boolean;
  unsafeNoCheck?: boolean;
}): Promise<LocalFixture> {
  const stock = options?.stock ?? 5;
  const priceCents = options?.priceCents ?? 3000;
  let writesEnabled = options?.writesEnabled ?? true;

  const tempDir = mkdtempSync(join(tmpdir(), "bookstore-d1-"));
  const cfgPath = join(tempDir, "wrangler.json");
  writeFileSync(
    cfgPath,
    JSON.stringify({
      name: "bookstore-fixture",
      compatibility_date: "2026-11-12",
      d1_databases: [
        {
          binding: "DB",
          database_name: "bookstore-test",
          database_id: "00000000-0000-0000-0000-000000000001",
        },
      ],
    })
  );

  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    configPath: cfgPath,
    persist: { path: join(tempDir, "state") },
  });
  const db = proxy.env.DB;

  if (options?.unsafeNoCheck) {
    await applySqlFile(db, "tests/fixtures/unsafe-schema.sql");
  } else {
    await applySqlFile(db, "migrations/0001_initial.sql");
    await applySqlFile(db, "migrations/0002_fts.sql");
  }
  await applySqlFile(db, "sql/seed.sql");
  if (!options?.unsafeNoCheck) {
    await applySqlFile(db, "migrations/0003_event_processing.sql");
    await applySqlFile(db, "migrations/0004_courses.sql");
  }
  await db
    .prepare("UPDATE books SET stock = ?, price_cents = ? WHERE id = 1")
    .bind(stock, priceCents)
    .run();

  const callWorker = async (
    path: string,
    init?: RequestInit,
    extraEnv?: Record<string, unknown>
  ) => {
    const req = new Request(`http://127.0.0.1${path}`, init);
    const env = {
      ...proxy.env,
      ASSETS: { fetch: async () => new Response("OK", { status: 200 }) } as unknown as Fetcher,
      WRITES_ENABLED: writesEnabled ? "true" : "false",
      ...extraEnv,
    };
    return worker.fetch(req, env as never);
  };

  return {
    db,
    bookId: 1,
    customerA: 1,
    customerB: 2,
    get writesEnabled() {
      return writesEnabled;
    },
    setWritesEnabled(enabled: boolean) {
      writesEnabled = enabled;
    },
    async resetStock(newStock: number, newPriceCents = 3000) {
      await db.prepare("DELETE FROM order_events").run();
      await db.prepare("DELETE FROM order_items").run();
      await db.prepare("DELETE FROM orders").run();
      await db
        .prepare("UPDATE books SET stock = ?, price_cents = ? WHERE id = 1")
        .bind(newStock, newPriceCents)
        .run();
    },
    fetch: callWorker,
    postOrder(input: Purchase) {
      return callWorker("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    },
    async assertDatabaseState(bookId, requestKeys, expected) {
      const bookRow = await db
        .prepare("SELECT stock FROM books WHERE id = ?")
        .bind(bookId)
        .first<{ stock: number }>();
      expect(bookRow?.stock).toBe(expected.stock);

      if (requestKeys.length === 0) {
        const orderCount = await db
          .prepare("SELECT COUNT(*) AS cnt FROM orders")
          .first<{ cnt: number }>();
        const itemCount = await db
          .prepare("SELECT COUNT(*) AS cnt FROM order_items")
          .first<{ cnt: number }>();
        const eventCount = await db
          .prepare("SELECT COUNT(*) AS cnt FROM order_events")
          .first<{ cnt: number }>();
        expect(orderCount?.cnt).toBe(expected.orders);
        expect(itemCount?.cnt).toBe(expected.items);
        expect(eventCount?.cnt).toBe(expected.events);
        return;
      }

      const placeholders = requestKeys.map(() => "?").join(", ");
      const ordersRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE request_key IN (${placeholders})`)
        .bind(...requestKeys)
        .first<{ cnt: number }>();
      expect(ordersRow?.cnt).toBe(expected.orders);

      const itemsRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM order_items i
           JOIN orders o ON o.id = i.order_id
           WHERE o.request_key IN (${placeholders})`
        )
        .bind(...requestKeys)
        .first<{ cnt: number }>();
      expect(itemsRow?.cnt).toBe(expected.items);

      const eventsRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM order_events e
           JOIN orders o ON o.id = e.order_id
           WHERE o.request_key IN (${placeholders})`
        )
        .bind(...requestKeys)
        .first<{ cnt: number }>();
      expect(eventsRow?.cnt).toBe(expected.events);
    },
    async dispose() {
      await proxy.dispose();
      rmSync(tempDir, { recursive: true, force: true });
    },
  };
}
