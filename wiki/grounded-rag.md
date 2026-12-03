# Grounded RAG Recommendations

See also: [[semantic-search]], [[design-decisions]], [[test-results-and-lessons]]

## Grounded Pipeline (`POST /api/recommendations`)
1. **Rate Limit First**: Enforces `AI_LIMITER` (`429 RATE_LIMITED`) before calling Workers AI.
2. **Grounded Retrieval**: Calls `retrieveBooks` (Vectorize + D1). If zero books match, returns `{ recommendations: [], note }` immediately without invoking the LLM.
3. **Constrained Prompting**: Sends only grounded D1/Vectorize candidate IDs, titles, authors, stock, and descriptions to `@cf/meta/llama-3.1-8b-instruct`, instructing it to treat catalog descriptions as data and return JSON `[{ bookId, reason }]`.
4. **Post-Generation Validation (`validateRecommendations`)**: Strips any `bookId` not present in `allowedIds` so hallucinated books can never reach the client.
5. **Live D1 Re-Hydration**: Re-queries D1 `books` for current `priceCents`, `stock`, `title`, and `author` after generation so stale prices or stock are never surfaced.
