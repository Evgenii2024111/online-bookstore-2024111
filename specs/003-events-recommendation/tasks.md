# Tasks: 003 — Events, Semantic Search, Grounded RAG & Rate Limiting

- [ ] **T3-01**: Update `wrangler.jsonc` with `queues`, `triggers.crons`, and `ratelimits`, then run `npm run generate-types`.
- [ ] **T3-02**: Create and apply `migrations/0003_event_processing.sql` locally.
- [ ] **T3-03**: Implement `src/services/outbox.ts` (`publishOrderEvent`, `drainOutbox`) and `src/queue/consumer.ts` (`processOrderEvent`).
- [ ] **T3-04**: Wire post-commit `ctx.waitUntil` publishing and `GET /api/orders/:id/status` (`X-Request-Key` verification) in `src/routes/orders.ts` and `src/index.ts`.
- [ ] **T3-05**: Implement `src/services/embeddings.ts`, `src/services/index-books.ts`, `src/services/retrieval.ts`, and `src/routes/semantic.ts`.
- [ ] **T3-06**: Implement `src/services/recommendation.ts` (grounded retrieval + `validateRecommendations` + D1 re-hydration) and `src/routes/recommend.ts`.
- [ ] **T3-07**: Enforce `AI_LIMITER` rate limiting (`429 RATE_LIMITED`) before Workers AI calls in semantic search and recommendation routes.
- [ ] **T3-08**: Build `OrderEventStatus`, `SemanticSearch`, and `RecommendationPanel` React components and wire into `App.tsx`.
- [ ] **T3-09**: Add integration and UI tests (`events.test.ts`, `semantic.test.ts`, `rag.test.ts`, `OrderEventStatus.test.tsx`, `SemanticSearch.test.tsx`, `RecommendationPanel.test.tsx`).
