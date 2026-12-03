import { apiError, checkRateLimit } from '../http';
import { retrieveBooks } from '../services/retrieval';

export type SemanticEnv = {
  DB: D1Database;
  AI?: Ai;
  VECTORIZE?: VectorizeIndex;
  AI_LIMITER?: RateLimit;
};

function parseLimit(raw: string | null): number | null {
  if (raw === null || raw === '') return 5;
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1 || n > 20) return null;
  return n;
}

export async function handleSemanticSearch(request: Request, env: SemanticEnv): Promise<Response> {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim();
  const limit = parseLimit(url.searchParams.get('limit'));

  if (!q || q.length > 200 || limit === null) {
    return apiError(
      400,
      'INVALID_INPUT',
      'Query parameter q (1-200 chars) and optional limit (1-20) are required.'
    );
  }

  const limited = await checkRateLimit(request, env, 'semantic');
  if (limited) return limited;

  try {
    const books = await retrieveBooks(env, q, limit);
    return Response.json(
      {
        query: q,
        books,
        mode: 'semantic',
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Semantic search dependency failure', err);
    return apiError(
      503,
      'DEPENDENCY_UNAVAILABLE',
      'Semantic search is temporarily unavailable.'
    );
  }
}
