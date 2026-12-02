# Test Results and Lessons Learned

## Test Executions — Session 2 (2026-12-02)
- **Full Vitest Run (`npm test`)**: **13/13 files, 46/46 tests passed**:
  - Unit (`tests/unit/`): `http.test.ts` (1), `purchase-validation.test.ts` (5), `search.test.ts` (3).
  - UI (`tests/ui/`): `app.test.tsx` (2), `KeywordSearch.test.tsx` (2), `OrderReceipt.test.tsx` (1), `PurchaseForm.test.tsx` (5) — `evidence/tests/lab2-ui.txt`.
  - Catalog (`tests/001-catalog.test.ts`): 9/9 passed.
  - Core A Integration & Concurrency (`tests/integration/` + `tests/concurrency/`):
    - `fts.test.ts` (4/4): FTS5 search, invalid mode 400, INSERT/UPDATE/DELETE triggers & live stock sync.
    - `purchase.test.ts` (7/7): TC-01..TC-08, TC-14..TC-16 (`AC-ORDER-01..09`).
    - `idempotency.test.ts` (3/3): Same-key replay 200, payload mismatch 409, simultaneous same-key race.
    - `purchase-concurrency.test.ts`: **20/20 independent trials PASS** (`[201, 409]`, `INSUFFICIENT_STOCK`, `stock=0`, `orders=1`, `items=1`, `events=1`) — `evidence/tests/lab2-concurrency.txt`.
    - `unsafe-purchase.test.ts` (20 trials per experiment) — `evidence/tests/lab2-negative-control.txt`:
      - **Experiment A (No CHECK, No Batch)**: `Overselling=20/20`, `PartialWrites=0/20`, `Correct=0/20`.
      - **Experiment B (CHECK Only, No Batch)**: `Overselling=0/20`, `PartialWrites=20/20`, `Correct=0/20`.
      - **Experiment C (CHECK + Atomic Batch)**: `Overselling=0/20`, `PartialWrites=0/20`, `Correct=20/20`.
- **Full Isolated Integration Run (`npm run test:integration`)**: **7/7 files, 27/27 tests passed** — `evidence/tests/lab2-integration.txt`.

## Lessons Learned
1. **Unconditional `UPDATE` + `CHECK` vs `WHERE stock >= qty` in `DB.batch`**:
   - Adding `WHERE stock >= ?` silently updates 0 rows without throwing an exception, allowing subsequent `INSERT` statements in the batch to commit invalid orders. Relying on `CHECK (stock >= 0)` guarantees a rollback exception.
2. **Negative Control Experiments Prove Detection Power**:
   - Running concurrent purchases without `DB.batch()` proved that `CHECK` alone leaves orphaned `orders` rows (`20/20` partial writes in Experiment B), while removing `CHECK` allows negative inventory (`20/20` overselling in Experiment A).
3. **Preserving Search Compatibility via Explicit Mode (`CHG-002`)**:
   - Exposing `?mode=fts` while retaining `?mode=like` as default avoids silently breaking substring expectations (`base` -> `Database`) tested in Session 1.

## Test Executions — Session 1 (2026-11-29)
- Unit: 1/1 passed | UI: 3/3 passed | Integration: 9/9 passed | Catalog: 9/9 passed.
