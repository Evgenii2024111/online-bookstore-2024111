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
| AC-UI-06 | | | | | Not run |
| AC-UI-07 | | | | | Not run |
| AC-EVT-01 | | | | | Not run |
| AC-EVT-02 | | | | | Not run |
| AC-EVT-03 | | | | | Not run |
| AC-EVT-04 | | | | | Not run |
| AC-EVT-05 | | | | | Not run |
| AC-SEM-01 | | | | | Not run |
| AC-SEM-02 | | | | | Not run |
| AC-RAG-01 | | | | | Not run |
| AC-RAG-02 | | | | | Not run |
| AC-RAG-03 | | | | | Not run |
| AC-SEC-01 | | | | | Not run |
| AC-EXT-01 | | | | | Not run |
| AC-EXT-02 | | | | | Not run |
| AC-EXT-03 | | | | | Not run |
