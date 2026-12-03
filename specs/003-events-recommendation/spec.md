# Feature Specification: 003 — Events, Semantic Search, Grounded RAG & Rate Limiting

**Spec ID:** `SPEC-003`  
**Status:** Approved  
**Milestone:** `core-b`  

## 1. Overview

Session 3 extends the Online Bookstore with asynchronous order event processing (Transactional Outbox + Cloudflare Queue + Idempotent Inbox + Cron reconciliation), vector-based semantic book discovery (Workers AI `@cf/baai/bge-small-en-v1.5` + Vectorize), grounded Retrieval-Augmented Generation (`POST /api/recommendations` using D1 as the source of truth), and edge rate limiting on AI-backed endpoints.

## 2. Acceptance Criteria

- **AC-EVT-01**: `POST /api/orders` atomically commits the order, decrements stock, and writes an unpublished `order_events` row (`published_at = NULL`, `processed_at = NULL`). Post-commit `ctx.waitUntil(publishOrderEvent(env, eventId))` publishes `{ eventId }` to `ORDER_QUEUE`; if queue publishing fails, the HTTP `201` purchase response is not failed.
- **AC-EVT-02**: A Cloudflare Cron trigger (`*/5 * * * *`) runs `drainOutbox(env)` (`LIMIT 50`) to publish any `order_events` rows where `published_at IS NULL`, setting `published_at = CURRENT_TIMESTAMP` on success.
- **AC-EVT-03**: The Queue consumer (`processOrderEvent(env, eventId)`) executes an atomic 3-statement D1 batch:
  1. `INSERT INTO processed_events (event_id) VALUES (?)` (primary key enforces idempotency; duplicate delivery is a safe no-op).
  2. `INSERT INTO sales_daily (day, book_id, qty_sold) ... ON CONFLICT(day, book_id) DO UPDATE SET qty_sold = qty_sold + excluded.qty_sold` joining `orders` and `order_items`.
  3. `UPDATE order_events SET processed_at = CURRENT_TIMESTAMP WHERE id = ?`.
- **AC-EVT-04**: Replaying the same `eventId` twice does not double-count `sales_daily.qty_sold`, and `SUM(sales_daily.qty_sold)` reconciles with `SUM(order_items.qty)` for processed orders.
- **AC-EVT-05**: `GET /api/orders/:id/status` requires the `X-Request-Key` header matching `orders.request_key`. Missing order, missing header, or mismatched key all return `404 ORDER_NOT_FOUND` (anti-enumeration). Valid requests return `{ orderId, status, eventStatus, publishedAt, processedAt }`.
- **AC-SEM-01**: `GET /api/books/semantic?q=...&limit=...` validates `q` (non-empty, max 200 chars) and `limit` (default 5, 1..20), returning `400 INVALID_INPUT` on invalid input.
- **AC-SEM-02**: Semantic search embeds `q` with Workers AI (`@cf/baai/bge-small-en-v1.5`, 384 dimensions), queries `VECTORIZE`, filters by `minScore` (0.35), validates vector IDs against `/^[1-9]\d*$/`, and hydrates matching books from D1 (excluding deleted/stale IDs). AI or Vectorize outages return `503 DEPENDENCY_UNAVAILABLE`.
- **AC-RAG-01**: `POST /api/recommendations` retrieves grounded candidate books via `retrieveBooks` (D1 + Vectorize). If no grounded candidates match, it returns `{ recommendations: [], note: ... }` without calling the LLM.
- **AC-RAG-02**: The LLM (`@cf/meta/llama-3.1-8b-instruct`) only receives grounded candidate IDs, titles, authors, and descriptions, and its JSON output is validated by `validateRecommendations(raw, allowedIds)` to strip any fabricated/hallucinated book IDs.
- **AC-RAG-03**: Returned recommendation items are re-hydrated with live D1 `priceCents`, `stock`, `title`, and `author` after generation so stale prices or stock are never surfaced.
- **AC-SEC-01**: `GET /api/books/semantic` and `POST /api/recommendations` enforce rate limiting (`AI_LIMITER`) before invoking Workers AI, returning `429 RATE_LIMITED` when the quota is exceeded.
- **AC-UI-06**: `OrderEventStatus` displays async event status (`queued`, `published`, `processed`) inside the order receipt using the original `requestKey`, and supports manual refresh.
- **AC-UI-07**: `SemanticSearch` and `RecommendationPanel` use `AbortController` to cancel in-flight requests on re-submit or unmount, and display loading, empty, rate-limit/error, and D1-verified result states cleanly.
