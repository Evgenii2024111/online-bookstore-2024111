import { QUALIFIED_BOOK_COLUMNS } from "../routes/catalog";

/**
 * Tokenize arbitrary search input into quoted FTS5 terms joined by AND.
 * Avoids passing raw FTS5 operators directly from user input.
 */
export function buildFtsQuery(input: string): string {
  const tokens = input.trim().match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.map((token) => `"${token}"`).join(" AND ");
}

export async function searchFts(db: D1Database, input: string) {
  const query = buildFtsQuery(input);
  if (!query) {
    return [];
  }
  const result = await db
    .prepare(
      `
      SELECT ${QUALIFIED_BOOK_COLUMNS}
      FROM books_fts
      JOIN books b ON b.id = books_fts.rowid
      WHERE books_fts MATCH ?
      ORDER BY bm25(books_fts), b.id
      LIMIT 10
    `
    )
    .bind(query)
    .all();
  return result.results;
}
