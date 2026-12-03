import { apiError, checkRateLimit } from '../http';
import { recommendBooks } from '../services/recommendation';

export type RecommendRouteEnv = {
  DB: D1Database;
  AI?: Ai;
  VECTORIZE?: VectorizeIndex;
  AI_LIMITER?: RateLimit;
};

export async function handleRecommend(request: Request, env: RecommendRouteEnv): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError(400, 'INVALID_INPUT', 'Invalid JSON body.');
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return apiError(400, 'INVALID_INPUT', 'Request body must be a JSON object.');
  }

  const body = rawBody as { query?: unknown; limit?: unknown };
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  const limit =
    body.limit === undefined
      ? 3
      : typeof body.limit === 'number' && Number.isSafeInteger(body.limit) && body.limit >= 1 && body.limit <= 10
        ? body.limit
        : null;

  if (!query || query.length > 200 || limit === null) {
    return apiError(
      400,
      'INVALID_INPUT',
      'query (1-200 chars) and optional limit (1-10) are required.'
    );
  }

  const limited = await checkRateLimit(request, env, 'recommend');
  if (limited) return limited;

  try {
    const result = await recommendBooks(env, query, limit);
    return Response.json(result, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Recommendation dependency failure', err);
    return apiError(
      503,
      'DEPENDENCY_UNAVAILABLE',
      'AI recommendations are temporarily unavailable.'
    );
  }
}
