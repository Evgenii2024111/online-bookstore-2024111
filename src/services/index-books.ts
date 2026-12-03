import { embedText } from './embeddings';

export type IndexEnv = {
  DB: D1Database;
  AI?: Ai;
  VECTORIZE?: VectorizeIndex;
};

type BookIndexRow = {
  id: number;
  title: string;
  author: string;
  description: string;
  categoryId: number;
};

function buildEmbeddingText(book: BookIndexRow): string {
  return [`Title: ${book.title}`, `Author: ${book.author}`, book.description].join('. ').slice(0, 1200);
}

export async function indexBook(env: IndexEnv, bookId: number): Promise<{ indexed: boolean }> {
  if (!env.VECTORIZE) throw new Error('VECTORIZE_UNAVAILABLE');
  const book = await env.DB.prepare(
    `SELECT id, title, author, description, category_id AS categoryId FROM books WHERE id = ?`
  )
    .bind(bookId)
    .first<BookIndexRow>();
  if (!book) return { indexed: false };

  const values = await embedText(env, buildEmbeddingText(book));
  await env.VECTORIZE.upsert([
    {
      id: String(book.id),
      values,
      metadata: { bookId: book.id, categoryId: book.categoryId },
    },
  ]);
  return { indexed: true };
}

export async function indexAllBooks(env: IndexEnv): Promise<{ indexed: number }> {
  if (!env.VECTORIZE) throw new Error('VECTORIZE_UNAVAILABLE');
  const { results } = await env.DB.prepare(
    `SELECT id, title, author, description, category_id AS categoryId FROM books ORDER BY id ASC LIMIT 100`
  ).all<BookIndexRow>();

  if (!results.length) return { indexed: 0 };

  const vectors: VectorizeVector[] = [];
  for (const book of results) {
    const values = await embedText(env, buildEmbeddingText(book));
    vectors.push({
      id: String(book.id),
      values,
      metadata: { bookId: book.id, categoryId: book.categoryId },
    });
  }

  await env.VECTORIZE.upsert(vectors);
  return { indexed: vectors.length };
}
