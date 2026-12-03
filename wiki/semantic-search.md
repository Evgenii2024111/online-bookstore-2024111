# Semantic Book Search (Workers AI + Vectorize)

See also: [[fts5-search]], [[grounded-rag]], [[design-decisions]]

## Pipeline (`GET /api/books/semantic`)
1. **Input Validation**: `q` (1–200 chars) and optional `limit` (1–20, default 5); invalid inputs return `400 INVALID_INPUT`.
2. **Edge Rate Limiting (`AC-SEC-01`)**: `AI_LIMITER` is checked before any Workers AI or Vectorize call, returning `429 RATE_LIMITED` when exceeded.
3. **Embedding (`@cf/baai/bge-small-en-v1.5`)**: `embedText` validates a 384-dimensional finite vector.
4. **Vectorize Query & ID Guard**: Filters matches by `minScore` (`0.35`) and `/^[1-9]\d*$/`, then hydrates live records from D1 `books` (dropping stale/deleted IDs).
5. **Failure Isolation**: AI or Vectorize outages return `503 DEPENDENCY_UNAVAILABLE`.
6. **Frontend (`SemanticSearch`)**: Uses `AbortController` to cancel in-flight requests on re-submit or unmount.
