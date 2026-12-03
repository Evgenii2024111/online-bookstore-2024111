export type ErrorCode =
  | 'INVALID_INPUT'
  | 'WRITES_DISABLED'
  | 'CUSTOMER_NOT_FOUND'
  | 'BOOK_NOT_FOUND'
  | 'ORDER_NOT_FOUND'
  | 'COURSE_NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  | 'IDEMPOTENCY_CONFLICT'
  | 'RATE_LIMITED'
  | 'DEPENDENCY_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'NOT_IMPLEMENTED'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'UNAUTHORIZED';

export function apiError(status: number, code: ErrorCode, message: string): Response {
  return Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export const writesAllowed = (value: unknown) => value === 'true';

export const todo = (lab: number) => apiError(501, 'NOT_IMPLEMENTED', `Student implementation in Lab ${lab}.`);

/**
 * Enforces edge rate limiting via AI_LIMITER before expensive AI/Vectorize calls.
 * Fails open only when AI_LIMITER binding is absent in isolated unit tests.
 */
export async function checkRateLimit(
  request: Request,
  env: { AI_LIMITER?: RateLimit },
  scope = 'ai'
): Promise<Response | null> {
  if (!env.AI_LIMITER) return null;
  const ip = request.headers.get('CF-Connecting-IP') ?? request.headers.get('X-Forwarded-For') ?? 'local';
  const { success } = await env.AI_LIMITER.limit({ key: `${scope}:${ip}` });
  if (!success) {
    return apiError(429, 'RATE_LIMITED', 'Too many AI requests. Please try again in a minute.');
  }
  return null;
}
