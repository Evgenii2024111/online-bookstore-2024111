import { embedText } from './embeddings';

export type RetrievalEnv = {
  DB: D1Database;
  AI?: Ai;
  VECTORIZE?: VectorizeIndex;
};

export type RetrievedBook = {
  id: number;
  title: string;
  author: string;
  description: string;
  priceCents: number;
  stock: number;
  categoryId: number;
  score: number;
};

const VALID_BOOK_ID_RE = /^[1-9]\d*$/;

/**
 * Retrieves semantically matching books from Vectorize and hydrates live records from D1.
 * Stale/deleted vector IDs and scores below minScore are filtered out.
 */
export async function retrieveBooks(
  env: RetrievalEnv,
  query: string,
  limit = 5,
  minScore = 0.35
): Promise<RetrievedBook[]> {
  if (!env.VECTORIZE) {
    throw new Error('VECTORIZE_UNAVAILABLE');
  }
  const vector = await embedText(env, query);
  const matches = await env.VECTORIZE.query(vector, {
    topK: Math.min(20, Math.max(limit * 4, 20)),
    returnMetadata: 'all',
  });

  const candidates: Array<{ id: number; score: number }> = [];
  const seen = new Set<number>();

  for (const match of matches.matches ?? []) {
    const score = typeof match.score === 'number' ? match.score : 0;
    if (score < minScore) continue;

    let id: number | null = null;
    if (VALID_BOOK_ID_RE.test(match.id)) {
      id = Number(match.id);
    } else if (/^doc:\d+$/.test(match.id)) {
      const metaBookId = match.metadata?.bookId ?? match.metadata?.book_id;
      if (typeof metaBookId === 'number' && Number.isSafeInteger(metaBookId) && metaBookId > 0) {
        id = metaBookId;
      }
    }

    if (id === null || !Number.isSafeInteger(id) || seen.has(id)) continue;
    seen.add(id);
    candidates.push({ id, score });
    if (candidates.length >= limit) break;
  }

  if (!candidates.length) return [];

  const placeholders = candidates.map(() => '?').join(', ');
  const { results } = await env.DB.prepare(
    `
    SELECT
      id,
      title,
      author,
      description,
      price_cents AS priceCents,
      stock,
      category_id AS categoryId
    FROM books
    WHERE id IN (${placeholders})
  `
  )
    .bind(...candidates.map((c) => c.id))
    .all<Omit<RetrievedBook, 'score'>>();

  const byId = new Map<number, Omit<RetrievedBook, 'score'>>();
  for (const row of results) {
    byId.set(row.id, row);
  }

  const hydrated: RetrievedBook[] = [];
  for (const c of candidates) {
    const book = byId.get(c.id);
    if (book) {
      hydrated.push({ ...book, score: c.score });
    }
  }
  return hydrated;
}
