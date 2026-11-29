# Browser Test Report

| Date | Local/remote target | AC | Action | API response / D1 proof | Screenshot path | Actual result |
|---|---|---|---|---|---|---|
| 2026-11-29 | http://127.0.0.1:8787 | AC-CATALOG-01 | Open home page | 200 OK, `{ books: [...] }` | evidence/browser/catalog.png | Catalog rendered with 6 book cards, prices and stock |
| 2026-11-29 | http://127.0.0.1:8787 | AC-SEARCH-01 | Search 'database' | 200 OK, `{ books: [ { id: 2, ... } ] }` | evidence/browser/search-database.png | Displayed matching database book card |
| 2026-11-29 | http://127.0.0.1:8787 | AC-SEARCH-06 | Search '  database  ' | 200 OK, identical response to 'database' | evidence/browser/search-padded.png | Displays identical search results after trim |
| 2026-11-29 | http://127.0.0.1:8787 | AC-CATALOG-02 | Click 'View details' on Book 1 | 200 OK, `{ id: 1, title: 'SQL for Beginners', ... }` | evidence/browser/detail-book-1.png | BookDetail section displays full book description |

Never expose request keys, secrets or private browser information.
