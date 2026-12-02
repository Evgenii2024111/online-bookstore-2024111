# React Purchase Flow & Error Handling

- **Components (`client/components/`)**:
  - `KeywordSearch.tsx`: Adds `#search-mode` selector (`SQL Search` / `Full-Text Search`) forwarding `(query, mode)` to `App.tsx`.
  - `PurchaseForm.tsx`: Controlled quantity input, live estimated total, `inFlight` & `pendingPurchase` refs (`crypto.randomUUID()`), submit lock (`Processing...`), error handling per `ErrorCode`, and `Retry Same Purchase` preservation on transient failures (`AC-UI-04`, `AC-UI-05`).
  - `OrderReceipt.tsx`: Renders historical purchase-time `unitPriceCents` and `totalCents` returned from D1 (`AC-UI-04`).
- **State Coordination (`client/App.tsx`)**:
  - `refreshBooks` wrapped in `useCallback` is shared by initial mount and `PurchaseForm.onPurchased` to pull updated stock from D1 after purchase or `409 INSUFFICIENT_STOCK`.
  - `pending` flag disables catalog navigation, search, and book switching while an unresolved purchase request is active so the `requestKey` is never accidentally lost on unmount.
- **Related**: [[idempotency]], [[sources/lab1-react-data-flow]], [[test-results-and-lessons]]
