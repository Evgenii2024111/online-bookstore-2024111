# Idempotent Purchases & Duplicate Protection

- **Problem**: If an order commits in D1 but a network failure prevents the client from receiving the HTTP `201` response, clicking purchase again without idempotency would create a second order and deduct inventory twice.
- **Mechanism (`AC-ORDER-04`, `AC-UI-05`)**:
  - **Client (`client/components/PurchaseForm.tsx`)**: Generates `crypto.randomUUID()` once per purchase intent into `useRef<Purchase | null>` and preserves the exact `requestKey`, `customerId`, `bookId`, and `qty` across transient network or HTTP `500` retries (`Retry Same Purchase`).
  - **Database (`migrations/0001_initial.sql`)**: `orders.request_key TEXT NOT NULL UNIQUE`.
  - **Worker (`src/services/purchase.ts`)**: Pre-checks `findOrder(db, requestKey)` and also re-checks inside the `catch` block after any unique constraint race:
    - Matching `(customerId, bookId, qty)` -> returns `200 OK` with original historical receipt (`order_items.price_cents`).
    - Mismatched payload -> returns `409 IDEMPOTENCY_CONFLICT`.
- **Related**: [[database-transactions]], [[react-purchase-flow]], [[design-decisions]]
