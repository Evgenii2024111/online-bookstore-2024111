# Project Log

## 2026-12-02 — Session 2 / Lab 2 Completion (Core A)
- **Specification & Planning (`specs/002-purchase/`)**:
  - Approved `spec.md`, `plan.md`, `data-model.md`, and `tasks.md` covering `AC-ORDER-01..09`, `AC-UI-04..05`, FTS5 (`CHG-002`), and write-guard behavior.
- **Database Migration (`migrations/0002_fts.sql`)**:
  - Added `order_events` outbox table (`UNIQUE(order_id, event_type)`), `idx_order_items_order_book`, `customers` view, and `books_fts` rebuild backfill.
  - Captured `EXPLAIN QUERY PLAN` showing `SCAN books` (LIKE) vs `SCAN books_fts VIRTUAL TABLE INDEX 0:M3` (`evidence/sql/lab2-fts-query-plan.txt`).
- **Backend & React Frontend**:
  - Implemented `src/services/search.ts`, `src/services/purchase.ts`, `src/routes/orders.ts`, and updated `src/routes/catalog.ts` & `src/index.ts`.
  - Implemented `client/components/OrderReceipt.tsx`, `PurchaseForm.tsx`, search-mode selector in `KeywordSearch.tsx`, and `App.tsx` integration.
  - Verified live `POST /api/orders` (`201 Created` -> `200 OK` replay) and SQL JOIN verification (`evidence/sql/lab2-purchase-verification.txt`).
- **Verification & Wiki**:
  - Executed unit, UI, FTS5, integration, 20-trial concurrency (`20/20 PASS`), and negative-control Experiments A/B/C.
  - Updated traceability matrix, raw evidence snapshots, and Obsidian knowledge pages.

## 2026-11-29 — Lab 0 and Session 1 Completion
- **Lab 0 Setup**:
  - Validated toolchain versions: Node v22.20.0, npm 10.9.3, wrangler 4.162.0.
  - Initialized starter repository, configured `wrangler.jsonc` and `vitest.config.ts`.
  - Verified local D1 database connectivity and `/api/health` endpoint.
  - Formulated Lab 0 extension proposal in `docs/proposal.md` for University Textbook Store (`courses`, `course_books`).
- **Session 1 Implementation**:
  - Implemented modular `src/routes/catalog.ts` providing `getBooks`, `getCategories`, `getBook`, and `searchBooks`.
  - Built React UI components: `BookCard`, `BookCatalog`, `KeywordSearch`, `BookDetail`, coordinated by `App.tsx`.
  - Executed and verified unit, UI, integration, and `001-catalog.test.ts` suites and demonstrated `CHG-001`.
