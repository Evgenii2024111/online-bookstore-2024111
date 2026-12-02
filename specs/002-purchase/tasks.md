# Implementation Tasks: 002 - FTS5 Search & Atomic Purchase

- [x] **T001** Verify existing database constraints in `migrations/0001_initial.sql` and local D1 (`AC-ORDER-01..07`).
- [x] **T002** Design atomic 4-statement `DB.batch()` purchase SQL and schema alignment (`AC-ORDER-01`, `AC-ORDER-03`, `AC-ORDER-05`, `AC-ORDER-06`).
- [x] **T003** Create `migrations/0002_fts.sql` adding `order_events`, `customers` view, `idx_order_items_order_book`, and `books_fts` rebuild backfill (`AC-ORDER-05`).
- [x] **T004** Verify FTS5 INSERT, UPDATE, DELETE synchronization triggers and stock-update isolation (`TC-17`).
- [x] **T005** Implement safe FTS5 search service (`src/services/search.ts`) and extend `GET /api/books/search?mode=like|fts` preserving Session 1 behavior.
- [x] **T006** Implement `src/services/purchase.ts` (`createPurchase`, `findOrder`, `samePayload`, post-rollback error diagnosis) (`AC-ORDER-01..07`).
- [x] **T007** Implement `src/routes/orders.ts` (`handleOrder`, write guard, validation) and connect in `src/index.ts` with standardized `apiError` (`AC-ORDER-08`, `AC-ORDER-09`).
- [x] **T008** Implement `client/components/PurchaseForm.tsx` and `mode` selector in `KeywordSearch.tsx` (`AC-UI-04`, `AC-UI-05`).
- [x] **T009** Implement `client/components/OrderReceipt.tsx` and integrate into `client/App.tsx` with `refreshBooks` and `pending` lock (`AC-UI-04`, `AC-UI-05`).
- [x] **T010** Create unit (`search.test.ts`, `purchase-validation.test.ts`), UI (`PurchaseForm.test.tsx`, `OrderReceipt.test.tsx`), and integration (`fts.test.ts`, `purchase.test.ts`, `idempotency.test.ts`) tests covering TC-01..TC-17.
- [x] **T011** Create 20-trial concurrency test (`tests/concurrency/purchase-concurrency.test.ts`) (`AC-ORDER-03`).
- [x] **T012** Create negative-control experiments A, B, and C (`tests/fixtures/unsafe-schema.sql`, `tests/concurrency/unsafe-purchase.ts`, `tests/concurrency/unsafe-purchase.test.ts`).
- [x] **T013** Perform spec convergence, collect real SQL/test evidence in `evidence/`, update `docs/traceability.md`, `docs/changes.md`, and `wiki/`, verify, merge to `main`, and tag `core-a`.
