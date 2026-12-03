# Project Change Log

This file tracks all specification changes, discoveries made during testing, and architectural adjustments in accordance with Constitution Principle VII ("Specifications are living documents; record every change").

---

## CHG-001: Query Whitespace Trimming & Sanitization

- **Change ID**: CHG-001
- **Feature**: `001-catalog-search`
- **Date**: 2026-11-21
- **Author**: Student (ID: 2024111)
- **Status**: Approved & Implemented

### 1. Reason
During testing of the search endpoint with queries containing leading or trailing whitespace (`q=%20%20database%20%20`), the original specification did not define handling for extraneous whitespace. As a result, un-sanitized whitespace could alter pattern matching or cause whitespace-only queries to bypass empty-query validation.

### 2. Impact
- **Specification**:
  - Added `FR-SEARCH-06`: Trim leading and trailing whitespace from the search query before evaluation.
  - Added `AC-SEARCH-06`: Searching `"  database  "` returns the same results as searching `"database"`.
  - Refined `AC-SEARCH-05`: Queries consisting solely of whitespace characters must return HTTP 400 Bad Request.
- **Codebase (`src/routes/catalog.ts`, `src/index.ts`)**:
  - `const q = rawQ.trim().toLowerCase();`
  - Rejection if `rawQ === null || rawQ.trim() === ''`.
- **Database**: No migration required; search pattern sanitization handled in API layer.

### 3. New Test & Verification Evidence
- **Test Case**: `it('AC-SEARCH-06: "  database  " returns the same results as "database"')` in `tests/001-catalog.test.ts`.
- **Evidence**: Executed via `npx vitest run`. Test passed with HTTP 200 and identical JSON response. Whitespace-only query tested in `AC-SEARCH-05` returning HTTP 400.

---

## CHG-002: Full-Text Search (FTS5) Mode Extension

- **Change ID**: CHG-002
- **Feature**: `002-purchase`
- **Date**: 2026-12-02
- **Author**: Student (ID: 20261124-DT)
- **Status**: Approved & Implemented

### 1. Reason
Replacing SQL `LIKE '%term%'` with FTS5 changes observable substring-matching behavior (e.g., searching `"base"` matches `"Database"` under `LIKE`, whereas FTS5 token matching requires token boundaries). To improve performance and BM25 ranking without breaking approved Session 1 search tests, `mode=fts` was introduced as an explicit opt-in mode while preserving `mode=like` as the default.

### 2. Impact
- **Specification (`specs/002-purchase/spec.md`)**:
  - Added `FR-FTS-01`, `FR-FTS-02`, `FR-FTS-03`.
- **Database (`migrations/0002_fts.sql`)**:
  - Verified `books_fts` + triggers (`books_ai`, `books_ad`, `books_au`) and ran `INSERT INTO books_fts(books_fts) VALUES ('rebuild')`.
- **Codebase (`src/services/search.ts`, `src/routes/catalog.ts`, `client/api.ts`, `client/components/KeywordSearch.tsx`)**:
  - Added safe tokenized `buildFtsQuery` / `searchFts` (`ORDER BY bm25(books_fts), b.id LIMIT 10`) and UI search-mode selector (`SQL Search` / `Full-Text Search`).
  - Unsupported `mode` values return HTTP `400 INVALID_INPUT`.

### 3. New Test & Verification Evidence
- **Unit & Integration**: `tests/unit/search.test.ts` and `tests/integration/fts.test.ts` (including INSERT/UPDATE/DELETE trigger sync & stock update verification).
- **SQL Query Plan**: Captured in `evidence/sql/lab2-fts-query-plan.txt`.


---

## CHG-003: University Textbook Required-Only Default & `?all=true` Filter

- **Change ID**: CHG-003
- **Feature**: `004-university-textbooks` (`EXT-01`)
- **Date**: 2026-12-03
- **Author**: Student (ID: 2024111)
- **Status**: Approved & Implemented

### 1. Reason
During Session 3 Step 7 review of `GET /api/courses/:id/books`, returning both required and recommended textbooks by default clutters syllabus views for students who only want mandatory textbooks, while faculty and students still need an option to view recommended supplementary books.

### 2. Impact
- **Specification (`specs/004-university-textbooks/spec.md`)**:
  - Added `AC-EXT-06`: `GET /api/courses/:id/books` defaults to returning only required textbooks (`cb.required = 1`), and returns both required and recommended textbooks when `?all=true` is passed.
  - Added `AC-UI-08`: `ExtensionPanel` includes a `Show all textbooks` checkbox toggling `?all=true`.
- **Codebase (`src/routes/courses.ts`, `client/api.ts`, `client/components/ExtensionPanel.tsx`)**:
  - `getCourseBooks` conditionally applies `AND cb.required = 1` unless `url.searchParams.get('all') === 'true'`.
  - `ExtensionPanel` renders `<input type="checkbox">` bound to `showAll`.

### 3. New Test & Verification Evidence
- **Integration**: `tests/integration/courses.test.ts` (`AC-EXT-03 & AC-EXT-06 (CHG-003)`).
- **UI**: `tests/ui/ExtensionPanel.test.tsx` (verifies default required-only rendering and `?all=true` toggle).

---

## Instructor-seeded Fault Exercise: AI Error Analysis (`EXT-01`)

- **Exercise Type**: Instructor-seeded Fault Exercise (Session 3 Step 7)
- **Faulty AI SQL Pattern**:
  ```sql
  SELECT * FROM books WHERE category_id = 1;
  ```
- **Why It Fails**:
  1. **Breaks M:N Relationship**: `category_id` on `books` models a `1:N` category assignment (`categories` → `books`), so a single book cannot belong to both `CS301 Database Systems` and `IS210 Data Management`.
  2. **Loses Relationship Attributes**: `books.category_id` has no way to represent `course_books.required` (`1` vs `0`) or course-specific metadata (`course_code`, `course_name`).
  3. **Wrong Course Scoping**: Querying `category_id = 1` ignores `course_id` entirely, returning unrelated category books and failing `404 COURSE_NOT_FOUND` validation for unknown course IDs.
- **Verified Fix (`src/routes/courses.ts`)**:
  - First validate course existence (`SELECT ... FROM courses WHERE id = ?`), returning `404 COURSE_NOT_FOUND` if absent.
  - Join through the `course_books` junction table with parameterized `course_id`:
    ```sql
    SELECT b.id, b.title, b.author, b.description, b.price_cents AS priceCents, b.stock, b.category_id AS categoryId, cb.required AS required
    FROM course_books cb
    JOIN books b ON b.id = cb.book_id
    WHERE cb.course_id = ?
    ORDER BY cb.required DESC, b.id ASC
    ```
