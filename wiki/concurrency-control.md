# Concurrency Control & Negative-Control Proof

- **Problem**: When `books.stock = 1` and Customer A & Customer B click purchase simultaneously, a naive `SELECT stock` followed by `UPDATE books` allows both readers to see `stock = 1` (**Read-Then-Write Race Condition**).
- **Solution**: Combine `DB.batch()` atomic execution with `CHECK (stock >= 0)` in SQLite/D1 (`AC-ORDER-03`).
- **Experimental Evidence (`tests/concurrency/`)**:
  - **20-Trial Concurrent Purchase Test (`purchase-concurrency.test.ts`)**: 20/20 trials returned `[201, 409]`, `INSUFFICIENT_STOCK`, final `stock = 0`, `orders = 1`, `items = 1`, `events = 1`.
  - **Negative Control (`unsafe-purchase.test.ts`)**:
    - *Experiment A (No CHECK, No Batch)*: `Overselling = 20/20`, `Correct = 0/20`
    - *Experiment B (CHECK Only, No Batch)*: `Overselling = 0/20`, `PartialWrites = 20/20` (orphaned orders!), `Correct = 0/20`
    - *Experiment C (CHECK + Atomic Batch)*: `Overselling = 0/20`, `PartialWrites = 0/20`, `Correct = 20/20`
- **Lesson**: Constraints (`CHECK`) and transactions (`DB.batch`) are complementary, not substitutes.
- **Related**: [[database-transactions]], [[test-results-and-lessons]], [[design-decisions]]
