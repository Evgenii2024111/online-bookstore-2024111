# Data Model & Integrity Design: 002 - FTS5 & Atomic Purchase

## 1. Existing Schema Alignment (`0001_initial.sql` + `0002_fts.sql`)
Because `migrations/0001_initial.sql` is already applied locally, `0002_fts.sql` extends it non-destructively:
- **`users` & `customers` view**: `users` holds synthetic customer accounts (`id`, `email UNIQUE`, `name`). `CREATE VIEW customers` mirrors `users` for compatibility. `orders.user_id` references `users(id)`.
- **`books`**: Enforces `stock INTEGER NOT NULL CHECK (stock >= 0)` and `price_cents INTEGER NOT NULL CHECK (price_cents >= 0)`. Integer cents avoid IEEE-754 floating-point rounding drift.
- **`orders`**: Enforces `request_key TEXT NOT NULL UNIQUE`, `user_id NOT NULL REFERENCES users(id)`, `total_cents INTEGER NOT NULL CHECK (total_cents >= 0)`.
- **`order_items`**: Stores historical purchase-time `price_cents` (`unitPriceCents` in API) so later catalog price edits never alter past receipts. Enforces `quantity > 0`, FK to `orders(id)` and `books(id)`, and `UNIQUE(order_id, book_id)`.
- **`order_events`** (added in `0002_fts.sql`): Transactional outbox table (`id PK`, `order_id NOT NULL REFERENCES orders(id)`, `event_type NOT NULL`, `payload`, `published_at`, `processed_at`, `created_at DEFAULT CURRENT_TIMESTAMP`, `UNIQUE(order_id, event_type)`).

## 2. Atomic Transaction Flow (`DB.batch`)
1. `INSERT INTO orders (user_id, request_key, total_cents)`
2. `UPDATE books SET stock = stock - ? WHERE id = ?` (relies on `CHECK (stock >= 0)` to raise an SQL error and roll back the entire batch on oversell; note that a `WHERE stock >= ?` clause without throwing would update 0 rows silently without triggering rollback)
3. `INSERT INTO order_items (order_id, book_id, quantity, price_cents)` reading authoritative price from `books`
4. `INSERT INTO order_events (order_id, event_type, payload)` (`'order.created'`)

## 3. Known & Accepted Design Limitations
- **FTS5 Export Limitation (`wrangler d1 export`)**: D1 SQL exports containing FTS5 virtual tables have compatibility limitations (`wrangler d1 export --compatibility=sqlite3_cli_only` targets SQLite CLI rather than direct D1 restoration). Recovery strategy uses D1 Time Travel for remote DB recovery or rebuilding `books_fts` from the authoritative `books` table (`INSERT INTO books_fts(books_fts) VALUES ('rebuild')`).
- **Post-Rollback Diagnostic Window**: If another request replenishes `books.stock` in the microsecond window between a `DB.batch` `CHECK` rollback and the diagnostic `SELECT stock` query in `catch`, the diagnostic helper may return `500 INTERNAL_ERROR` instead of `409 INSUFFICIENT_STOCK`. Accepted limitation.
- **In-Memory Request Key Lifetime**: `PurchaseForm` stores the unresolved `requestKey` in a React `useRef` while mounted; reloading the browser clears it from memory.
