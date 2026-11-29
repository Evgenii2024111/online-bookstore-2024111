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
