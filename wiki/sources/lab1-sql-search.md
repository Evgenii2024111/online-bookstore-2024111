# Lab 1: SQL Keyword Search API
- **Path**: `src/routes/catalog.ts`
- **AC**: `AC-SEARCH-01`, `AC-SEARCH-02`, `AC-SEARCH-03`, `AC-SEARCH-04`, `AC-SEARCH-05`
- **Date**: 2026-11-29
- **Status**: Verified

## Implementation Details
- Endpoint: `GET /api/books/search?q={query}`
- SQL Query:
  ```sql
  SELECT id, category_id AS categoryId, title, author, description, price_cents AS priceCents, stock
  FROM books
  WHERE LOWER(title) LIKE ? ESCAPE '!'
     OR LOWER(author) LIKE ? ESCAPE '!'
  ORDER BY id
  LIMIT 10;
  ```
- Parameterized binding prevents SQL injection.
- LIKE special characters (`%`, `_`, `!`) properly escaped.
- Case-insensitivity achieved using SQLite `LOWER(...)`.
- Maximum 10 results enforced by `LIMIT 10`.
