# Idempotent Queue Consumer & Daily Sales Rollup

See also: [[transactional-outbox]], [[database-transactions]], [[idempotency]]

## Architecture
- **Producer**: `POST /api/orders` commits the order + `order_events` row atomically, then triggers post-commit `ctx.waitUntil(publishOrderEvent(env, eventId))`. Queue failure never fails the `201` purchase response.
- **Cron Safety Net**: `scheduled()` runs `drainOutbox(env)` (`LIMIT 50`) every 5 minutes (`*/5 * * * *`) to publish any unpublished `order_events` rows (`published_at IS NULL`).
- **Idempotent Inbox (`processOrderEvent`)**: Executes an atomic 3-statement D1 `DB.batch()`:
  1. `INSERT INTO processed_events (event_id) VALUES (?)` — primary key blocks duplicate side effects.
  2. `INSERT INTO sales_daily (day, book_id, qty_sold) ... ON CONFLICT(day, book_id) DO UPDATE SET qty_sold = qty_sold + excluded.qty_sold` joining `orders` and `order_items` (`oi.quantity`).
  3. `UPDATE order_events SET processed_at = CURRENT_TIMESTAMP WHERE id = ?`.
- **Scoped Status (`GET /api/orders/:id/status`)**: Requires matching `X-Request-Key` header; missing order, missing header, or mismatched key all return `404 ORDER_NOT_FOUND` (anti-enumeration).
