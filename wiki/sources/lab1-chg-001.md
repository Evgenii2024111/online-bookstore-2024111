# Lab 1: CHG-001 Query Whitespace Normalization
- **Path**: `docs/changes.md`, `src/routes/catalog.ts`, `tests/integration/catalog.test.ts`
- **AC**: `AC-SEARCH-06`, `AC-SEARCH-05`
- **Date**: 2026-11-29
- **Status**: Verified

## Rule Discovery & Lifecycle
- **Discovery**: User queries with leading/trailing spaces (`q=%20%20database%20%20`) failed to match without trimming.
- **Specification Feedback**: Followed SDD cycle:
  1. Documented change request in `docs/changes.md` (`CHG-001`).
  2. Updated `specs/001-catalog-search/spec.md` with `FR-SEARCH-06` and `AC-SEARCH-06`.
  3. Implemented `.trim()` in `src/routes/catalog.ts`.
  4. Added integration test verifying `"  database  "` yields identical result to `"database"`.
