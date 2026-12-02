# Architecture & Implementation Plan: 002 - FTS5 Search & Atomic Purchase

## 1. Summary
Build Session 2 Core A capabilities on top of the Session 1 baseline (`0001_initial.sql`, `src/routes/catalog.ts`, React catalog UI) without breaking Session 1 search acceptance criteria (`AC-SEARCH-01..06`).

## 2. Database Layer (`migrations/0002_fts.sql`)
- Preserve applied `migrations/0001_initial.sql` unchanged.
- Add `order_events` table with `UNIQUE (order_id, event_type)` for transactional outbox.
- Add `UNIQUE INDEX idx_order_items_order_book ON order_items(order_id, book_id)`.
- Add `customers` view (`SELECT id, email, name, created_at FROM users`) for query compatibility.
- Verify `books_fts` + triggers (`books_ai`, `books_ad`, `books_au`) and run `INSERT INTO books_fts(books_fts) VALUES ('rebuild')`.

## 3. Worker Services & Routes
- **`src/services/search.ts`**: `buildFtsQuery` (safe unicode token extraction + `"token"` AND joining) and `searchFts` (`bm25(books_fts), b.id` ordering, authoritative prices/stock from `books`).
- **`src/routes/catalog.ts`**: Extend `searchBooks(db, rawQuery, mode)` to accept `like` (default) or `fts`, returning `400 INVALID_INPUT` on invalid `mode`.
- **`src/services/purchase.ts`**: `findOrder`, `samePayload`, `receiptResponse`, and `createPurchase` executing 4 SQL statements in `db.batch([...])` with post-rollback diagnostics (`404 BOOK_NOT_FOUND`, `404 CUSTOMER_NOT_FOUND`, `409 INSUFFICIENT_STOCK`, `409 IDEMPOTENCY_CONFLICT`, `500 INTERNAL_ERROR`).
- **`src/routes/orders.ts`**: `handleOrder` enforcing `writesAllowed(env.WRITES_ENABLED)`, JSON body parsing, positive safe integer validation, and trimmed `requestKey` validation (`1..128` chars).
- **`src/index.ts`**: Route `POST /api/orders`, `405 METHOD_NOT_ALLOWED` for invalid HTTP methods on known API endpoints, and standardized `apiError` JSON error envelopes for all 404/405/500 responses.

## 4. React Client (`client/`)
- Update `client/api.ts`: `searchBooks(q, signal?, mode?)`.
- Update `client/components/KeywordSearch.tsx`: Add `#search-mode` selector (`SQL Search` / `Full-Text Search`).
- Add `client/components/OrderReceipt.tsx`: Format historical purchase-time unit price & total.
- Add `client/components/PurchaseForm.tsx`: Quantity input, estimated total, `useRef` request key (`crypto.randomUUID()`), `inFlight` lock, error code handling, same-key retry button, and `onPurchased` stock refresh callback.
- Update `client/App.tsx`: Integrate `PurchaseForm`, `useCallback` `refreshBooks`, and `pending` lock preventing navigation during unresolved purchases.

## 5. Verification Strategy
- **Unit**: `tests/unit/search.test.ts`, `tests/unit/purchase-validation.test.ts`.
- **UI**: `tests/ui/KeywordSearch.test.tsx`, `tests/ui/OrderReceipt.test.tsx`, `tests/ui/PurchaseForm.test.tsx`.
- **Integration**: `tests/integration/fts.test.ts`, `tests/integration/purchase.test.ts` (TC-01..TC-16), `tests/integration/idempotency.test.ts`.
- **Concurrency & Negative Control**: `tests/concurrency/purchase-concurrency.test.ts` (20 isolated trials) and `tests/concurrency/unsafe-purchase.test.ts` (Experiments A/B/C with `tests/fixtures/unsafe-schema.sql`).
