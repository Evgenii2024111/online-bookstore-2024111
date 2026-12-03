# Traceability matrix

Add extension ACs according to the approved spec. Do not mark PASS until executed.

| AC | Spec | Migration / SQL | Worker / UI | Test / evidence | Last actual result |
|---|---|---|---|---|---|
| AC-SEARCH-01 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-SEARCH-02 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-SEARCH-03 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-SEARCH-04 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-SEARCH-05 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-SEARCH-06 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | src/routes/catalog.ts | tests/integration/catalog.test.ts | PASS |
| AC-ORDER-01 | specs/002-purchase/spec.md | migrations/0001_initial.sql, 0002_fts.sql | src/services/purchase.ts, src/routes/orders.ts | tests/integration/purchase.test.ts, evidence/sql/lab2-purchase-verification.txt | PASS |
| AC-ORDER-02 | specs/002-purchase/spec.md | migrations/0001_initial.sql (CHECK stock>=0) | src/services/purchase.ts | tests/integration/purchase.test.ts | PASS |
| AC-ORDER-03 | specs/002-purchase/spec.md | migrations/0001_initial.sql, 0002_fts.sql | src/services/purchase.ts (DB.batch) | tests/concurrency/purchase-concurrency.test.ts (20/20), evidence/tests/lab2-concurrency.txt | PASS |
| AC-ORDER-04 | specs/002-purchase/spec.md | migrations/0001_initial.sql (UNIQUE request_key) | src/services/purchase.ts | tests/integration/idempotency.test.ts, evidence/sql/lab2-purchase-verification.txt | PASS |
| AC-ORDER-05 | specs/002-purchase/spec.md | migrations/0002_fts.sql (order_events) | src/services/purchase.ts | tests/integration/purchase.test.ts, evidence/sql/lab2-purchase-verification.txt | PASS |
| AC-ORDER-06 | specs/002-purchase/spec.md | migrations/0001_initial.sql, 0002_fts.sql | src/services/purchase.ts (DB.batch) | tests/integration/purchase.test.ts, tests/concurrency/unsafe-purchase.test.ts | PASS |
| AC-ORDER-07 | specs/002-purchase/spec.md | migrations/0001_initial.sql | src/services/purchase.ts, src/routes/orders.ts | tests/unit/purchase-validation.test.ts, tests/integration/purchase.test.ts | PASS |
| AC-ORDER-08 | specs/002-purchase/spec.md | wrangler.jsonc (WRITES_ENABLED=false) | src/routes/orders.ts, src/http.ts | tests/integration/starter.test.ts, tests/integration/purchase.test.ts | PASS |
| AC-ORDER-09 | specs/002-purchase/spec.md | — | src/http.ts (apiError), src/index.ts | tests/unit/purchase-validation.test.ts, tests/integration/purchase.test.ts | PASS |
| AC-UI-01 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | client/App.tsx, client/components/BookCatalog.tsx | tests/ui/app.test.tsx, evidence/tests/lab1-ui.txt | PASS |
| AC-UI-02 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql, 0002_fts.sql | client/components/KeywordSearch.tsx | tests/ui/KeywordSearch.test.tsx, evidence/tests/lab2-ui.txt | PASS |
| AC-UI-03 | specs/001-catalog-search/spec.md | migrations/0001_initial.sql | client/components/BookDetail.tsx | tests/ui/app.test.tsx, evidence/tests/lab1-ui.txt | PASS |
| AC-UI-04 | specs/002-purchase/spec.md | migrations/0001_initial.sql, 0002_fts.sql | client/components/PurchaseForm.tsx, OrderReceipt.tsx | tests/ui/OrderReceipt.test.tsx, tests/ui/PurchaseForm.test.tsx, evidence/tests/lab2-ui.txt | PASS |
| AC-UI-05 | specs/002-purchase/spec.md | — | client/components/PurchaseForm.tsx, App.tsx | tests/ui/PurchaseForm.test.tsx, evidence/tests/lab2-ui.txt | PASS |
| AC-UI-06 | specs/003-events-recommendation/spec.md | migrations/0003_event_processing.sql | client/components/OrderEventStatus.tsx, OrderReceipt.tsx, PurchaseForm.tsx | tests/ui/OrderEventStatus.test.tsx, evidence/tests/session3-ui.txt | PASS |
| AC-UI-07 | specs/003-events-recommendation/spec.md | — | client/components/SemanticSearch.tsx, RecommendationPanel.tsx | tests/ui/SemanticSearch.test.tsx, RecommendationPanel.test.tsx, evidence/tests/session3-ui.txt | PASS |
| AC-UI-08 | specs/004-university-textbooks/spec.md | migrations/0004_courses.sql | client/components/ExtensionPanel.tsx | tests/ui/ExtensionPanel.test.tsx, evidence/tests/session3-ui.txt | PASS |
| AC-EVT-01 | specs/003-events-recommendation/spec.md | migrations/0002_fts.sql | src/services/outbox.ts, src/routes/orders.ts | tests/integration/events.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-EVT-02 | specs/003-events-recommendation/spec.md | migrations/0002_fts.sql | src/services/outbox.ts (drainOutbox), src/index.ts (scheduled) | tests/integration/events.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-EVT-03 | specs/003-events-recommendation/spec.md | migrations/0003_event_processing.sql | src/queue/consumer.ts, src/index.ts (queue) | tests/integration/events.test.ts, evidence/sql/session3-processed-events.txt | PASS |
| AC-EVT-04 | specs/003-events-recommendation/spec.md | migrations/0003_event_processing.sql (sales_daily) | src/queue/consumer.ts | tests/integration/events.test.ts, evidence/sql/session3-sales-daily.txt | PASS |
| AC-EVT-05 | specs/003-events-recommendation/spec.md | migrations/0002_fts.sql | src/routes/orders.ts (getOrderStatus) | tests/integration/events.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-SEM-01 | specs/003-events-recommendation/spec.md | — | src/routes/semantic.ts | tests/integration/semantic.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-SEM-02 | specs/003-events-recommendation/spec.md | migrations/0001_initial.sql | src/services/embeddings.ts, retrieval.ts, semantic.ts | tests/integration/semantic.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-RAG-01 | specs/003-events-recommendation/spec.md | — | src/services/recommendation.ts, src/routes/recommend.ts | tests/integration/rag.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-RAG-02 | specs/003-events-recommendation/spec.md | — | src/services/recommendation.ts (validateRecommendations) | tests/integration/rag.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-RAG-03 | specs/003-events-recommendation/spec.md | migrations/0001_initial.sql | src/services/recommendation.ts (D1 re-hydration) | tests/integration/rag.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-SEC-01 | specs/003-events-recommendation/spec.md | wrangler.jsonc (AI_LIMITER) | src/http.ts (checkRateLimit), semantic.ts, recommend.ts | tests/integration/semantic.test.ts, rag.test.ts | PASS |
| AC-EXT-01 | specs/004-university-textbooks/spec.md | migrations/0004_courses.sql | src/routes/courses.ts | tests/integration/courses.test.ts, evidence/sql/session3-courses.txt | PASS |
| AC-EXT-02 | specs/004-university-textbooks/spec.md | migrations/0004_courses.sql | src/routes/courses.ts (listCourses) | tests/integration/courses.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-EXT-03 | specs/004-university-textbooks/spec.md | migrations/0004_courses.sql | src/routes/courses.ts (getCourseBooks) | tests/integration/courses.test.ts, evidence/tests/session3-integration.txt | PASS |
| AC-EXT-04 | specs/004-university-textbooks/spec.md | — | src/routes/courses.ts (404 COURSE_NOT_FOUND) | tests/integration/courses.test.ts | PASS |
| AC-EXT-05 | specs/004-university-textbooks/spec.md | migrations/0004_courses.sql (PK course_id, book_id) | src/routes/courses.ts | tests/integration/courses.test.ts | PASS |
| AC-EXT-06 | specs/004-university-textbooks/spec.md (CHG-003) | migrations/0004_courses.sql | src/routes/courses.ts (?all=true), ExtensionPanel.tsx | tests/integration/courses.test.ts, tests/ui/ExtensionPanel.test.tsx | PASS |
