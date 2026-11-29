# Lab 1: React Data Flow & Component Architecture
- **Path**: `client/App.tsx`, `client/components/`
- **AC**: `AC-UI-01`, `AC-CATALOG-01`, `AC-SEARCH-01`
- **Date**: 2026-11-29
- **Status**: Verified

## Component Hierarchy
- `App.tsx`: Manages root application state (`books`, `loading`, `error`, `mode`, `selectedId`, `health`).
- `KeywordSearch.tsx`: Controlled input form with `busy` state lock preventing overlapping requests, triggers `onSearch`.
- `BookCatalog.tsx`: Renders grid of `BookCard` components with stable `key={book.id}` or "No books found." status.
- `BookCard.tsx`: Displays book information, stock status (`Sold out` vs `In stock: X`), and details trigger.
- `BookDetail.tsx`: Fetches single book by ID via abortable `useEffect` with cleanup, renders full metadata.
