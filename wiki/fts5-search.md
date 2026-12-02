# FTS5 Full-Text Search & Synchronization

- **SQL `LIKE` vs FTS5 (`evidence/sql/lab2-fts-query-plan.txt`)**:
  - `LIKE '%database%'` executes `SCAN books` (full table scan due to leading wildcard).
  - `books_fts MATCH '"database"'` uses `SCAN books_fts VIRTUAL TABLE INDEX 0:M3` joined by primary key (`SEARCH b USING INTEGER PRIMARY KEY (rowid=?)`) ordered by `bm25(books_fts), b.id`.
- **Synchronization (`migrations/0001_initial.sql`, `migrations/0002_fts.sql`)**:
  - Triggers `books_ai` (INSERT), `books_ad` (DELETE), and `books_au` (`UPDATE OF title, author, description`) keep `books_fts` synced automatically without reindexing stock/price changes.
  - Migration `0002_fts.sql` runs `INSERT INTO books_fts(books_fts) VALUES ('rebuild')` for initial backfill.
- **Safe Query Builder (`src/services/search.ts`)**:
  - `buildFtsQuery` extracts alphanumeric/unicode tokens (`[\p{L}\p{N}]+`), quotes them, and joins with `AND` so user punctuation cannot cause FTS5 syntax errors.
  - Preserves Session 1 `mode=like` as default while enabling `?mode=fts` (`CHG-002`).
- **Backup Limitation**: `wrangler d1 export --compatibility=sqlite3_cli_only` targets SQLite CLI rather than direct D1 restoration for virtual tables; remote recovery relies on D1 Time Travel or FTS5 rebuild from `books`.
- **Related**: [[sources/lab1-sql-search]], [[database-transactions]], [[design-decisions]]
