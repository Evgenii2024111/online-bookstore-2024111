# Implementation Plan: 003 — Events, Semantic Search, Grounded RAG & Rate Limiting

**Spec ID:** `SPEC-003`  
**Status:** Approved  

## Architecture & Module Layout

1. **Cloudflare Bindings (`wrangler.jsonc`)**
   - `queues.producers`: `ORDER_QUEUE` -> `bookstore-orders`
   - `queues.consumers`: `bookstore-orders` (`max_batch_size: 10`, `max_retries: 3`, `dead_letter_queue: "bookstore-orders-dlq"`)
   - `triggers.crons`: `["*/5 * * * *"]`
   - `ratelimits`: `AI_LIMITER` (`namespace_id: "1001"`, `simple: { limit: 20, period: 60 }`)
2. **D1 Migration (`migrations/0003_event_processing.sql`)**
   - `processed_events(event_id INTEGER PRIMARY KEY REFERENCES order_events(id), processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`
   - `sales_daily(day TEXT NOT NULL, book_id INTEGER NOT NULL REFERENCES books(id), qty_sold INTEGER NOT NULL CHECK (qty_sold >= 0), PRIMARY KEY (day, book_id))`
3. **Backend Services & Handlers (`src/`)**
   - `src/services/outbox.ts`: `publishOrderEvent(env, eventId)`, `drainOutbox(env)`
   - `src/queue/consumer.ts`: `processOrderEvent(env, eventId)`
   - `src/routes/orders.ts`: post-commit `ctx.waitUntil(publishOrderEvent(env, ...))` and `getOrderStatus(request, env, orderId)`
   - `src/services/embeddings.ts`: `embedText(env, text)` (384-dim check)
   - `src/services/index-books.ts`: `indexBook(env, bookId)`, `indexAllBooks(env)`
   - `src/services/retrieval.ts`: `retrieveBooks(env, query, limit, minScore)`
   - `src/routes/semantic.ts`: `handleSemanticSearch(request, env)`
   - `src/services/recommendation.ts`: `validateRecommendations(raw, allowedIds)`, `recommendBooks(env, query, limit)`
   - `src/routes/recommend.ts`: `handleRecommend(request, env)`
   - `src/http.ts`: `ErrorCode` additions (`ORDER_NOT_FOUND`, `COURSE_NOT_FOUND`) + `checkRateLimit(request, env)`
   - `src/index.ts`: route `/api/books/semantic` before `/api/books/:id`, `/api/recommendations`, `/api/orders/:id/status`, `/api/admin/index`, plus `scheduled` and `queue` Worker exports.
4. **Frontend (`client/`)**
   - `client/types.ts`, `client/api.ts`
   - `client/components/OrderEventStatus.tsx` (wired into `OrderReceipt` with original `requestKey`)
   - `client/components/SemanticSearch.tsx`
   - `client/components/RecommendationPanel.tsx`
   - `client/App.tsx`: navigation tabs for Catalog, Keyword Search, Semantic Search, AI Recommendation, Courses.
