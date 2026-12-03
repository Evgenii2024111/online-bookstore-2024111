# AI Prompt & SDD Interaction Log

This log documents AI agent invocations, skill usage, prompt inputs, and verification outcomes for the Online Bookstore capstone.

---

## Session 1 / Lab 1 — Spec-Anchored SDD & DB Design (2026-11-21)

### Entry 1: Constitution Creation
- **Skill**: `/skill speckit-constitution`
- **Prompt**:
  ```text
  Create the Online Bookstore constitution with the 8 core principles:
  1. Database integrity comes first.
  2. Every feature has testable acceptance criteria.
  3. Use normalized relational schemas (3NF).
  4. Use parameterized SQL only.
  5. All purchases are atomic; no overselling, no duplicate orders.
  6. AI-generated code is accepted only with real test evidence.
  7. Specifications are living documents; record every change.
  8. Never use real payment information.
  ```
- **Output Artifact**: `.specify/memory/constitution.md`
- **Result**: Approved. Principles codified.

### Entry 2: Feature Specification (Catalog & Search)
- **Skill**: `/skill speckit-specify`
- **Prompt**:
  ```text
  Feature: Book Catalog and Book Search.
  Customers can list books, view one book, and search books by title or author.
  Search is case-insensitive. Return at most 10 books.
  No match returns an empty list. Do not implement code yet.
  Write testable acceptance criteria: AC-SEARCH-01 through AC-SEARCH-05.
  ```
- **Output Artifact**: `specs/001-catalog-search/spec.md`
- **Result**: Approved.

### Entry 3: Architecture Planning & 3NF Data Model
- **Skill**: `/skill speckit-plan`
- **Prompt**:
  ```text
  Create plan.md and data-model.md covering the ERD of the 6 common tables in 3NF:
  categories, books, users, orders, order_items, cart_items.
  Cardinalities, constraints: CHECK (stock >= 0), UNIQUE (orders.request_key), integer price_cents, Orders <-> Books M:N through order_items.
  ```
- **Output Artifacts**: `specs/001-catalog-search/plan.md`, `specs/001-catalog-search/data-model.md`
- **Result**: Approved.

### Entry 4: Task Breakdown
- **Skill**: `/skill speckit-tasks`
- **Output Artifact**: `specs/001-catalog-search/tasks.md`
- **Result**: Approved tasks covering migrations, API, and tests.

### Entry 5: Implementation & Migration
- **Skill**: `/skill speckit-implement`
- **Actions**:
  - Generated `migrations/0001_initial.sql` for all 6 common tables and FTS5 search index.
  - Applied locally: `npx wrangler d1 migrations apply bookstore-db --local` (17 commands succeeded).
  - Seeded database: `npx wrangler d1 execute bookstore-db --local --file sql/seed.sql` (3 commands succeeded).
  - Implemented endpoints in `src/index.ts`: `GET /api/books`, `GET /api/books/:id`, `GET /api/books/search?q=`, `GET /api/categories`.
  - Created test suite: `tests/001-catalog.test.ts`.

### Entry 6: Feed-back Rule Discovery (CHG-001)
- **Discovery**: Query `q=%20%20database%20%20` revealed lack of whitespace specification.
- **Action**: Recorded `CHG-001` in `docs/changes.md`. Added `FR-SEARCH-06` and `AC-SEARCH-06` to `specs/001-catalog-search/spec.md`.
- **Code & Test Fix**: Added `.trim()` and `AC-SEARCH-06` test case.
- **Verification**: `npx vitest run` passed (9 passed).

### Entry 7: Extension Specification
- **Skill**: `/skill speckit-specify`
- **Prompt**:
  ```text
  Draft extension spec for University Textbook Store: specs/004-university-textbooks/spec.md.
  Draft ERD with courses and course_books. No code implementation.
  ```
- **Output Artifact**: `specs/004-university-textbooks/spec.md`
- **Result**: Approved.

---

## Session 2 / Lab 2 — FTS5, Atomic Purchase, Concurrency & Outbox (2026-12-02)

### Entry 8: Feature Specification, Plan & Data Model (`002-purchase`)
- **Artifacts**: `specs/002-purchase/spec.md`, `specs/002-purchase/plan.md`, `specs/002-purchase/data-model.md`, `specs/002-purchase/tasks.md`
- **Scope**: FTS5 search (`mode=fts` via `CHG-002`), atomic D1 `DB.batch()` purchase transaction, `CHECK (stock >= 0)`, `UNIQUE(request_key)` idempotency, `order_events` transactional outbox, `WRITES_ENABLED` guard, standardized `apiError` envelope, and React `PurchaseForm` / `OrderReceipt`.

### Entry 9: Implementation, Tests & Convergence
- **Actions**:
  - Created and applied `migrations/0002_fts.sql` (`order_events`, `idx_order_items_order_book`, `customers` view, FTS5 `rebuild` backfill).
  - Implemented `src/services/search.ts`, `src/services/purchase.ts`, `src/routes/orders.ts`, and updated `src/routes/catalog.ts` & `src/index.ts`.
  - Implemented `client/components/OrderReceipt.tsx`, `client/components/PurchaseForm.tsx`, search mode selector in `KeywordSearch.tsx`, and integrated `refreshBooks` + `pending` lock in `client/App.tsx`.
  - Verified all unit, UI, integration, 20-trial concurrency, and negative-control (Experiments A/B/C) suites against real `workerd` + D1 (`evidence/tests/`, `evidence/sql/`).
  - Ingested sanitized snapshots into `wiki/raw/` and updated the Obsidian knowledge graph.


---

## Session 3 / Lab 3 — Queues, Semantic Search, RAG & Individual Extension (2026-12-03)

### Entry 10: Feature Specifications (`003-events-recommendation` & `004-university-textbooks`)
- **Artifacts**: `specs/003-events-recommendation/{spec.md, plan.md, data-model.md, tasks.md}` and `specs/004-university-textbooks/{spec.md, plan.md, data-model.md, tasks.md}`.
- **Scope**: Transactional Outbox + Cloudflare Queue + Idempotent Inbox (`processed_events`, `sales_daily`), Cron `drainOutbox`, `GET /api/orders/:id/status` (`X-Request-Key` anti-enumeration), Semantic Search (`@cf/baai/bge-small-en-v1.5` + Vectorize + D1 hydration), Grounded RAG (`@cf/meta/llama-3.1-8b-instruct` + `validateRecommendations` + D1 re-hydration), `AI_LIMITER` (`429 RATE_LIMITED`), and University Textbook Course Mapping (`EXT-01`).

### Entry 11: Implementation, Fault Analysis (`CHG-003`), Verification & Wiki
- **Actions**:
  - Updated `wrangler.jsonc` (`queues`, `triggers.crons`, `ratelimits`), ran `npm run generate-types`, created & applied `migrations/0003_event_processing.sql` and `migrations/0004_courses.sql` locally.
  - Implemented `src/services/{outbox,embeddings,index-books,retrieval,recommendation}.ts`, `src/queue/consumer.ts`, `src/routes/{orders,semantic,recommend,courses}.ts`, and `src/index.ts` (`fetch`, `scheduled`, `queue`).
  - Implemented `OrderEventStatus`, `SemanticSearch`, `RecommendationPanel`, `ExtensionPanel` and wired them into `OrderReceipt`, `PurchaseForm`, and `App.tsx`.
  - Documented `CHG-003` (`AC-EXT-06` required-only default / `?all=true`) and Instructor-seeded Fault Exercise in `docs/changes.md`.
  - Ran `npm run typecheck && npm run build && npm test` (21/21 test files, 64/64 tests passed) and captured evidence in `evidence/tests/session3-*.txt` and `evidence/sql/session3-*.txt`.
