# Data Model: 003 — Event Processing & Daily Sales Rollup

**Spec ID:** `SPEC-003`

```mermaid
erDiagram
    order_events ||--o| processed_events : "idempotency inbox (1:0..1)"
    books ||--o{ sales_daily : "daily rollup (1:N)"

    processed_events {
        integer event_id PK, FK
        text processed_at
    }

    sales_daily {
        text day PK
        integer book_id PK, FK
        integer qty_sold
    }
```

## Tables

- **`processed_events`**: Guarantees at-most-once side-effect execution per `order_events.id`. Duplicate queue deliveries hit the `PRIMARY KEY` constraint on `event_id` and abort cleanly without mutating `sales_daily`.
- **`sales_daily`**: Daily sales aggregation keyed by `(day, book_id)` where `day` is `date(o.created_at)` (`YYYY-MM-DD`). `qty_sold` is constrained by `CHECK (qty_sold >= 0)` and updated atomically via `ON CONFLICT(day, book_id) DO UPDATE SET qty_sold = qty_sold + excluded.qty_sold`.
