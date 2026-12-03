import type {
  Book,
  Category,
  Course,
  CourseBook,
  Health,
  OrderEventStatusResult,
  Purchase,
  RankedBook,
  Receipt,
  RecommendationResult,
} from './types';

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

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string
  ) {
    super(message);
  }
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: { code?: ErrorCode; message?: string };
    } | null;
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'INTERNAL_ERROR',
      body?.error?.message ?? `Request failed (${res.status}).`
    );
  }
  return res.json() as Promise<T>;
}

export const getHealth = (signal?: AbortSignal) => json<Health>('/api/health', { signal });

export const getCategories = (signal?: AbortSignal) =>
  json<{ categories: Category[] }>('/api/categories', { signal });

export const getBooks = (signal?: AbortSignal) =>
  json<{ books: Book[] }>('/api/books', { signal });

export const getBook = (id: number, signal?: AbortSignal) =>
  json<Book>(`/api/books/${id}`, { signal });

export const searchBooks = (
  q: string,
  signal?: AbortSignal,
  mode: 'like' | 'fts' = 'like'
) =>
  json<{ books: Book[] }>(
    `/api/books/search?q=${encodeURIComponent(q)}&mode=${mode}`,
    { signal }
  );

export const purchase = (input: Purchase) =>
  json<Receipt>('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

export const getOrderStatus = (
  orderId: number,
  requestKey: string,
  signal?: AbortSignal
) =>
  json<OrderEventStatusResult>(`/api/orders/${orderId}/status`, {
    signal,
    headers: { 'X-Request-Key': requestKey },
  });

export const semanticSearch = (q: string, limit = 5, signal?: AbortSignal) =>
  json<{ query: string; books: RankedBook[]; mode: string }>(
    `/api/books/semantic?q=${encodeURIComponent(q)}&limit=${limit}`,
    { signal }
  );

export const recommend = (query: string, limit = 3, signal?: AbortSignal) =>
  json<RecommendationResult>('/api/recommendations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, limit }),
    signal,
  });

export const getCourses = (signal?: AbortSignal) =>
  json<{ courses: Course[] }>('/api/courses', { signal });

export const getCourseBooks = (
  courseId: number,
  signal?: AbortSignal,
  showAll = false
) =>
  json<{ course: Course; books: CourseBook[] }>(
    `/api/courses/${courseId}/books${showAll ? '?all=true' : ''}`,
    { signal }
  );
