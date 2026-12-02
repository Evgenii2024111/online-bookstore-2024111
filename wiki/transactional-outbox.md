# Transactional Outbox (`order_events`)

- **Problem**: Updating `order_events` or publishing to Cloudflare Queues outside the database transaction risks losing events if the Worker crashes right after committing an order.
- **Solution (`migrations/0002_fts.sql`, `src/services/purchase.ts`)**:
  - Added `order_events(id PK, order_id FK -> orders(id), event_type, payload, published_at, processed_at, created_at)` with `UNIQUE(order_id, event_type)`.
  - Every successful purchase inserts `'order.created'` inside the exact same `db.batch([...])` as the order and inventory update (`AC-ORDER-05`).
  - Failed/rolled-back purchases leave zero rows in `order_events` (`AC-ORDER-06`).
- **Next Stage (Session 3)**: A Queue producer will publish unpublished `order_events` (`published_at IS NULL`) to Cloudflare Queues for asynchronous aggregation (`sales_daily`).
- **Related**: [[database-transactions]], [[design-decisions]]
