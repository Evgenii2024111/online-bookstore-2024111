# Lab 1: Relational Database Design
- **Path**: `migrations/0001_initial.sql`
- **AC**: `AC-CATALOG-01`, `AC-CATALOG-02`, `AC-CATALOG-03`
- **Date**: 2026-11-29
- **Status**: Verified

## Key Decisions & Schema
- Implemented 6 common relational tables: `categories`, `books`, `customers`, `orders`, `order_items`, `order_events`.
- Enforces 3NF: No transitive dependencies; category data normalized into `categories`.
- Foreign Keys: `books.category_id -> categories(id)`, `orders.customer_id -> customers(id)`, `order_items.order_id -> orders(id)`, `order_items.book_id -> books(id)`.
- Constraints: `stock >= 0`, `price_cents > 0`, `orders.request_key UNIQUE`, `categories.name UNIQUE`.
- Decimal monetary values stored as integer `price_cents` to prevent IEEE 754 float precision loss.
