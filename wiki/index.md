# Online Bookstore Project Wiki

## Core Documentation
- [[WIKI-RULES]] — Rules and guidelines for wiki curation
- [[design-decisions]] — Key architectural and schema decisions
- [[test-results-and-lessons]] — Test executions, lessons learned, and regression safeguards
- [[log]] — Daily chronological record of project milestones

## Session 2 Knowledge Graph (Core A: Transactions, Concurrency & FTS5)
- [[database-transactions]] — D1 `DB.batch()` all-or-nothing atomicity and rollback behavior
- [[concurrency-control]] — Race conditions, 20-trial concurrent proofs, and negative controls
- [[idempotency]] — Request-key UUID preservation, `UNIQUE` constraint, and `409` conflicts
- [[fts5-search]] — `books_fts` inverted index, triggers, query plans, and export limitations
- [[transactional-outbox]] — Atomic `order_events` emission alongside `orders`
- [[react-purchase-flow]] — `PurchaseForm`, `OrderReceipt`, `useRef` retries, and `pending` lock

## Session 3 Knowledge Graph (Core B: Queues, Semantic Search, RAG & Extension)
- [[idempotent-consumer]] — `processed_events`, `sales_daily`, Cron drain, and `X-Request-Key` status
- [[semantic-search]] — `@cf/baai/bge-small-en-v1.5`, Vectorize ID guard, D1 hydration, and `AI_LIMITER`
- [[grounded-rag]] — Grounded retrieval, `validateRecommendations`, and live D1 re-hydration
- [[individual-extension]] — `EXT-01` University Textbook `courses` ↔ `course_books` M:N mapping and `CHG-003`

## Ingested Source Records (Lab 1)
- [[sources/lab1-database-design]] — Relational 3NF database schema & D1 migrations
- [[sources/lab1-sql-search]] — SQL keyword search, parameterization & escaping
- [[sources/lab1-react-data-flow]] — React full-stack catalog & component hierarchy
- [[sources/lab1-chg-001]] — SDD change management lifecycle for search whitespace normalization
