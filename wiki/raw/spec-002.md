# Feature Specification: 002 - FTS5 Search & Atomic Book Purchase
Spec ID: SPEC-002
Status: Approved
Course Features: CORE-03 (FTS5 Search), CORE-04 (Atomic Purchase & Inventory Integrity), CORE-05 (Idempotent Retry), CORE-06 (Transactional Outbox)

## 1. Feature Description
Extend the Online Bookstore so customers can perform fast token-based Full-Text Search (FTS5) alongside existing SQL `LIKE` search, and safely purchase books in an atomic transaction that preserves stock integrity, prevents duplicate orders via an idempotency request key, records a transactional outbox event (`order.created`), respects the environment write guard (`WRITES_ENABLED`), and displays live receipts and error feedback in React.

## 2. User Story
As a bookstore customer,
I want to purchase a selected book,
so that I can receive an accurate order receipt without creating duplicate orders or invalid inventory.

## 3. Functional Requirements
- **FR-FTS-01**: Maintain an FTS5 virtual table `books_fts` synchronized with `books` via `AFTER INSERT`, `AFTER DELETE`, and `AFTER UPDATE` triggers, backfilled on migration (`rebuild`).
- **FR-FTS-02**: Support optional `mode=like|fts` query parameter on `GET /api/books/search`. Default is `like` to preserve all Session 1 `AC-SEARCH-01..06` behavior without regression. Unsupported `mode` values return HTTP `400 INVALID_INPUT`.
- **FR-FTS-03**: Tokenize FTS5 input safely via `buildFtsQuery` (`[\p{L}\p{N}]+` quoted and joined with `AND`) so user punctuation cannot trigger FTS5 syntax errors. Join `books_fts` back to `books` (`ORDER BY bm25(books_fts), b.id LIMIT 10`) to read authoritative `priceCents` and `stock`.
- **FR-ORDER-01**: Expose `POST /api/orders` accepting `{ customerId, bookId, qty, requestKey }` (`requestKey` 1–128 trimmed non-empty characters, positive safe integers for IDs and `qty`).
- **FR-ORDER-02**: Enforce local write guard (`WRITES_ENABLED === "true"`). If not `"true"`, return HTTP `403 WRITES_DISABLED` with zero database mutations.
- **FR-ORDER-03**: Execute order creation (`orders`), stock deduction (`books` with `CHECK (stock >= 0)`), order line item (`order_items` preserving authoritative purchase-time price), and outbox event (`order_events` with `event_type = 'order.created'`) in a single atomic `DB.batch()`.
- **FR-ORDER-04**: Guarantee idempotency via `UNIQUE(request_key)`: replaying the same `requestKey` with matching `(customerId, bookId, qty)` returns HTTP `200 OK` with the original receipt and no extra deduction; reusing `requestKey` with a different payload returns HTTP `409 IDEMPOTENCY_CONFLICT`.
- **FR-ORDER-05**: Every non-2xx API error returns the standard envelope `{ error: { code, message } }`.
- **FR-UI-04 / FR-UI-05**: Provide React `PurchaseForm`, `OrderReceipt`, and `KeywordSearch` mode selector (`SQL Search` / `Full-Text Search`), preserving the generated `requestKey` across transient failures while preventing navigation changes during unresolved purchases.

## 4. Clarifications & Approved Decisions
| Question | Decision |
|---|---|
| Can one order contain multiple types of books? | No. One book type per order. |
| What quantities are allowed? | Positive safe integers (`>= 1`). |
| Should the browser provide the purchase price? | No. Always retrieve the authoritative price from D1 (`books.price_cents`). |
| Are actual payments required? | No. Simulated purchases only. |
| What if the same `requestKey` is reused with a different payload? | Return HTTP `409 IDEMPOTENCY_CONFLICT`. |
| Are real customer accounts required? | No. Synthetic demo customers (`users` / `customers` view) only. |
| Are Queues required in Session 2? | No. Outbox events stay in `order_events`; Queue consumption is Session 3. |
| Are Durable Objects mandatory? | No. Optional; inventory integrity is proven in D1 directly. |
| How does `order_items` / `orders` map to `0001_initial.sql`? | Reuse existing `orders.user_id` (`customerId` in API), `orders.total_cents`, and `order_items.price_cents` (`unitPriceCents` in API) without altering `0001_initial.sql`. |

## 5. Acceptance Criteria
- **AC-ORDER-01**: Stock 5, purchase 1 -> HTTP `201`, stock becomes 4, 1 order row, 1 order item row.
- **AC-ORDER-02**: Purchasing a book with stock 0 (or `qty > stock`) returns HTTP `409 INSUFFICIENT_STOCK` without creating an order.
- **AC-ORDER-03**: Two concurrent purchases at stock 1 -> exactly one succeeds (`201`) and one fails (`409 INSUFFICIENT_STOCK`), final stock 0, 1 order, 1 item, 1 event.
- **AC-ORDER-04**: Retrying the same `requestKey` and payload returns HTTP `200` with identical receipt; reusing the `requestKey` with changed `qty`, `bookId`, or `customerId` returns HTTP `409 IDEMPOTENCY_CONFLICT`.
- **AC-ORDER-05**: Every successful order creates exactly one `order.created` event in `order_events`.
- **AC-ORDER-06**: A rejected purchase leaves 0 new rows in `orders`, `order_items`, and `order_events`.
- **AC-ORDER-07**: Invalid customers (`404 CUSTOMER_NOT_FOUND`), invalid books (`404 BOOK_NOT_FOUND`), or invalid quantities (`0`, `-1`, `1.5` -> `400 INVALID_INPUT`) are rejected without database mutations.
- **AC-ORDER-08**: If `WRITES_ENABLED` is not `"true"`, `POST /api/orders` returns HTTP `403 WRITES_DISABLED` without mutation.
- **AC-ORDER-09**: Every non-2xx API response uses `{ error: { code, message } }`.
- **AC-UI-04**: A successful purchase displays `OrderReceipt` (historical unit price & total) and refreshed catalog stock from D1.
- **AC-UI-05**: `PurchaseForm` displays sold-out errors and refreshes stock, retries using the preserved `requestKey` after network/500 failure, and distinguishes `IDEMPOTENCY_CONFLICT`.
