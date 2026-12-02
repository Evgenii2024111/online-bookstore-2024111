# Database Transactions & Atomicity

- **Concept**: A transaction treats multiple SQL writes as one indivisible logical unit (all-or-nothing **ACID** atomicity).
- **Online Bookstore Mapping (`src/services/purchase.ts`)**:
  1. `INSERT INTO orders (user_id, request_key, total_cents)`
  2. `UPDATE books SET stock = stock - ? WHERE id = ?`
  3. `INSERT INTO order_items (order_id, book_id, quantity, price_cents)`
  4. `INSERT INTO order_events (order_id, event_type, payload)`
- **Implementation**: Executed inside `db.batch([...])` on Cloudflare D1.
- **Why Unconditional `UPDATE` + `CHECK` Matters**:
  - Using `WHERE stock >= ?` returns 0 modified rows without throwing an SQL exception, so `db.batch` would continue committing the `orders`, `order_items`, and `order_events` rows!
  - Relying on `stock INTEGER NOT NULL CHECK (stock >= 0)` guarantees that any oversell triggers an SQL error that rolls back the entire batch (`AC-ORDER-02`, `AC-ORDER-06`).
- **Related**: [[concurrency-control]], [[idempotency]], [[transactional-outbox]], [[design-decisions]]
