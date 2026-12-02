# Design Decisions

## DD-001: Strict Relational 3NF Schema & Constraint Protection
- **Context**: Ensuring database integrity is paramount (Constitution Principle I & III).
- **Decision**: Implemented 6 core tables (`categories`, `books`, `customers`, `orders`, `order_items`, `order_events`) with strict foreign keys, non-null checks, and unique constraints.
- **Consequences**: Avoids update anomalies and prevents orphan records or negative stock directly at the D1 engine layer.

## DD-002: Integer Representation for Monetary Values (`price_cents`)
- **Context**: Floating-point rounding errors in financial transactions.
- **Decision**: Store all currency amounts as integer cents (`price_cents`). Convert to formatted dollars (`$XX.YY`) only at the presentation layer.
- **Consequences**: Accurate financial accounting without precision drift.

## DD-003: Parameterized SQL with Literal Character Escaping
- **Context**: Protecting against SQL injection and unexpected LIKE wildcards.
- **Decision**: All D1 queries utilize `.bind(...)` placeholders. Search queries escape `%`, `_`, and `!` before building search patterns.
- **Consequences**: Complete immunity to SQL injection.

## DD-004: React Controlled Forms with Submit-Lock Pattern
- **Context**: Preventing race conditions and out-of-order API responses from fast sequential queries.
- **Decision**: Form inputs and submit buttons are disabled (`busy`) while network requests are pending, with `AbortController` cancellation on unmount or re-query.
- **Consequences**: Predictable, stable UI state without stale response overwrites.

## Decision: Atomic Book Purchase
### Problem
Concurrent purchases may cause negative stock, duplicate orders, or incomplete orders.
### Decision
Use a Cloudflare D1 atomic `DB.batch()` transaction (`src/services/purchase.ts`) together with:
- `CHECK (stock >= 0)` constraint (`migrations/0001_initial.sql`)
- `UNIQUE (request_key)` constraint (`migrations/0001_initial.sql`)
- Foreign keys (`orders.user_id`, `order_items.order_id`, `order_items.book_id`, `order_events.order_id`)
- Transactional outbox (`order_events` added in `migrations/0002_fts.sql`)
- Safe `mode=fts` full-text search extension (`CHG-002`, `src/services/search.ts`)
### Reason
- The `CHECK` constraint prevents negative inventory at the SQLite/D1 engine boundary.
- The atomic batch prevents partial writes (rolling back `orders` if `UPDATE books` fails).
- The `UNIQUE` constraint prevents duplicate orders on retry.
- Foreign keys protect relational integrity across entities.
### Related Knowledge
- [[database-transactions]]
- [[concurrency-control]]
- [[idempotency]]
- [[fts5-search]]
- [[transactional-outbox]]
- [[react-purchase-flow]]
### Evidence
- Approved specification: `specs/002-purchase/spec.md` (`AC-ORDER-01..09`, `AC-UI-04..05`)
- Actual SQL & API proof: `evidence/sql/lab2-fts-query-plan.txt`, `evidence/sql/lab2-purchase-verification.txt`
- Concurrency & negative-control test logs: `evidence/tests/lab2-concurrency.txt`, `evidence/tests/lab2-negative-control.txt`
