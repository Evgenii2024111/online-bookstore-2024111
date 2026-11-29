# Test Results and Lessons Learned

## Test Executions (2026-11-29)
- **Unit Tests**: `npm run test:unit` -> 1/1 passed (`http.test.ts` write guard verification).
- **UI Tests**: `npm run test:ui` -> 3/3 passed (`app.test.tsx` shell & error handling, `KeywordSearch.test.tsx` form submission).
- **Integration Tests**: `npm run test:integration` -> 9/9 passed (`starter.test.ts` + `catalog.test.ts` AC-SEARCH-01..06 in isolated test worker).
- **Catalog Acceptance Tests**: `npm run test:catalog` -> 9/9 passed (`tests/001-catalog.test.ts` AC-CATALOG-01..03, AC-SEARCH-01..06).

## Lessons Learned
1. **Isolated Integration Database Lifecycle**:
   - Cloudflare Workers integration tests using ephemeral temporary directories require executing D1 migrations and seed files directly against the isolated test database before worker boot to prevent `SQLITE_ERROR: no such table`.
2. **Accessible Form Testing**:
   - Testing libraries enforce strict ARIA compliance. Having multiple elements matching `role="alert"` simultaneously can cause ambiguous selector collisions. Alerts should be scoped conditionally based on application state.
3. **Spec-Driven Change Lifecycle (CHG-001)**:
   - When user input anomalies (such as leading/trailing whitespace) are discovered during real testing, specifications must be updated first before patching production code.
