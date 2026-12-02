import { apiError } from '../http';
import { searchFts } from '../services/search';

export const BOOK_COLUMNS = `
  id,
  category_id AS categoryId,
  category_id,
  title,
  author,
  description,
  price_cents AS priceCents,
  price_cents,
  stock
`;

export const QUALIFIED_BOOK_COLUMNS = `
  b.id,
  b.category_id AS categoryId,
  b.category_id,
  b.title,
  b.author,
  b.description,
  b.price_cents AS priceCents,
  b.price_cents,
  b.stock
`;

export async function getBooks(db: D1Database) {
  const { results } = await db.prepare(`
    SELECT ${BOOK_COLUMNS}
    FROM books
    ORDER BY id
  `).all();
  return Response.json({
    books: results
  });
}

export async function getCategories(db: D1Database) {
  const { results } = await db.prepare(`
    SELECT id, name
    FROM categories
    ORDER BY id
  `).all();
  return Response.json({
    categories: results
  });
}

export async function getBook(db: D1Database, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    return apiError(400, 'INVALID_INPUT', 'Invalid book ID.');
  }
  const book = await db.prepare(`
    SELECT ${BOOK_COLUMNS}
    FROM books
    WHERE id = ?
  `).bind(id).first();

  if (!book) {
    return apiError(404, 'BOOK_NOT_FOUND', 'Book not found.');
  }
  return Response.json(book);
}

export async function searchBooks(
  db: D1Database,
  rawQuery: string | null,
  rawMode: string | null = 'like'
) {
  if (rawQuery === null) {
    return apiError(400, 'INVALID_INPUT', 'Search query must contain 1–100 characters.');
  }
  // Trim leading and trailing whitespace per CHG-001 (FR-SEARCH-06)
  const query = rawQuery.trim();
  if (query.length === 0 || query.length > 100) {
    return apiError(400, 'INVALID_INPUT', 'Search query must contain 1–100 characters.');
  }

  const mode = rawMode ?? 'like';
  if (mode !== 'like' && mode !== 'fts') {
    return apiError(400, 'INVALID_INPUT', 'Unsupported search mode. Use like or fts.');
  }

  if (mode === 'fts') {
    const results = await searchFts(db, query);
    return Response.json({
      books: results
    });
  }

  // Escape LIKE special characters
  const escaped = query.replace(/[!%_]/g, char => `!${char}`);
  const pattern = `%${escaped.toLowerCase()}%`;

  const { results } = await db.prepare(`
    SELECT ${BOOK_COLUMNS}
    FROM books
    WHERE LOWER(title) LIKE ? ESCAPE '!'
       OR LOWER(author) LIKE ? ESCAPE '!'
    ORDER BY id
    LIMIT 10
  `).bind(pattern, pattern).all();

  return Response.json({
    books: results
  });
}
