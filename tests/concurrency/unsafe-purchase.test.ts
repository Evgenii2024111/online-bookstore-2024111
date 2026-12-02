import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFreshLocalFixture, type LocalFixture } from "../fixtures/purchase-fixtures";
import { unsafePurchase } from "./unsafe-purchase";

function createBarrier(parties: number) {
  let arrived = 0;
  let release!: () => void;
  const gate = new Promise<void>((res) => {
    release = res;
  });
  return async () => {
    arrived += 1;
    if (arrived >= parties) release();
    await gate;
  };
}

describe("Negative Control Experiments A, B, and C (20 Trials Each)", () => {
  let noCheckFixture: LocalFixture;
  let withCheckFixture: LocalFixture;

  beforeAll(async () => {
    noCheckFixture = await createFreshLocalFixture({ stock: 1, unsafeNoCheck: true });
    withCheckFixture = await createFreshLocalFixture({ stock: 1, unsafeNoCheck: false });
  }, 30000);

  afterAll(async () => {
    await noCheckFixture.dispose();
    await withCheckFixture.dispose();
  });

  it("Experiment A: Unsafe non-transactional purchase WITHOUT CHECK causes overselling & negative stock", async () => {
    let oversellTrials = 0;
    let partialWriteTrials = 0;
    let correctTrials = 0;

    for (let trial = 0; trial < 20; trial++) {
      await noCheckFixture.resetStock(1);
      const barrier = createBarrier(2);
      const keyA = crypto.randomUUID();
      const keyB = crypto.randomUUID();

      await Promise.all([
        unsafePurchase(
          noCheckFixture.db,
          { customerId: 1, bookId: 1, qty: 1, requestKey: keyA },
          barrier
        ),
        unsafePurchase(
          noCheckFixture.db,
          { customerId: 2, bookId: 1, qty: 1, requestKey: keyB },
          barrier
        ),
      ]);

      const book = await noCheckFixture.db
        .prepare("SELECT stock FROM books WHERE id = 1")
        .first<{ stock: number }>();
      const orders = await noCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM orders")
        .first<{ cnt: number }>();
      const items = await noCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM order_items")
        .first<{ cnt: number }>();

      const stockVal = book?.stock ?? 0;
      const orderCount = orders?.cnt ?? 0;
      const itemCount = items?.cnt ?? 0;

      if (stockVal < 0 || orderCount > 1) oversellTrials++;
      if (orderCount !== itemCount) partialWriteTrials++;
      if (stockVal === 0 && orderCount === 1 && itemCount === 1) correctTrials++;
    }

    console.log(
      `Experiment A (No CHECK, No Batch): Overselling=${oversellTrials}/20, PartialWrites=${partialWriteTrials}/20, Correct=${correctTrials}/20`
    );
    // Negative control proves our concurrency scenario detects overselling failures!
    expect(oversellTrials).toBeGreaterThan(0);
  });

  it("Experiment B: CHECK constraint WITHOUT atomic DB.batch prevents negative stock but leaves orphaned orders", async () => {
    let oversellTrials = 0;
    let partialWriteTrials = 0;
    let correctTrials = 0;

    for (let trial = 0; trial < 20; trial++) {
      await withCheckFixture.resetStock(1);
      const barrier = createBarrier(2);
      const keyA = crypto.randomUUID();
      const keyB = crypto.randomUUID();

      await Promise.all([
        unsafePurchase(
          withCheckFixture.db,
          { customerId: 1, bookId: 1, qty: 1, requestKey: keyA },
          barrier
        ),
        unsafePurchase(
          withCheckFixture.db,
          { customerId: 2, bookId: 1, qty: 1, requestKey: keyB },
          barrier
        ),
      ]);

      const book = await withCheckFixture.db
        .prepare("SELECT stock FROM books WHERE id = 1")
        .first<{ stock: number }>();
      const orders = await withCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM orders")
        .first<{ cnt: number }>();
      const items = await withCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM order_items")
        .first<{ cnt: number }>();

      const stockVal = book?.stock ?? 0;
      const orderCount = orders?.cnt ?? 0;
      const itemCount = items?.cnt ?? 0;

      expect(stockVal).toBeGreaterThanOrEqual(0);
      if (stockVal < 0) oversellTrials++;
      if (orderCount > itemCount || orderCount > 1) partialWriteTrials++;
      if (stockVal === 0 && orderCount === 1 && itemCount === 1) correctTrials++;
    }

    console.log(
      `Experiment B (CHECK Only, No Batch): Overselling=${oversellTrials}/20, PartialWrites=${partialWriteTrials}/20, Correct=${correctTrials}/20`
    );
    expect(oversellTrials).toBe(0);
    expect(partialWriteTrials).toBeGreaterThan(0);
  });

  it("Experiment C: CHECK constraint + atomic DB.batch prevents both negative stock and partial writes (20/20 pass)", async () => {
    let oversellTrials = 0;
    let partialWriteTrials = 0;
    let correctTrials = 0;

    for (let trial = 0; trial < 20; trial++) {
      await withCheckFixture.resetStock(1);
      const keyA = crypto.randomUUID();
      const keyB = crypto.randomUUID();

      const results = await Promise.all([
        withCheckFixture.postOrder({ customerId: 1, bookId: 1, qty: 1, requestKey: keyA }),
        withCheckFixture.postOrder({ customerId: 2, bookId: 1, qty: 1, requestKey: keyB }),
      ]);
      expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);

      const book = await withCheckFixture.db
        .prepare("SELECT stock FROM books WHERE id = 1")
        .first<{ stock: number }>();
      const orders = await withCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM orders")
        .first<{ cnt: number }>();
      const items = await withCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM order_items")
        .first<{ cnt: number }>();
      const events = await withCheckFixture.db
        .prepare("SELECT COUNT(*) AS cnt FROM order_events")
        .first<{ cnt: number }>();

      if ((book?.stock ?? -1) < 0) oversellTrials++;
      if ((orders?.cnt ?? 0) !== 1 || (items?.cnt ?? 0) !== 1 || (events?.cnt ?? 0) !== 1) {
        partialWriteTrials++;
      } else {
        correctTrials++;
      }
    }

    console.log(
      `Experiment C (CHECK + Atomic Batch): Overselling=${oversellTrials}/20, PartialWrites=${partialWriteTrials}/20, Correct=${correctTrials}/20`
    );
    expect(oversellTrials).toBe(0);
    expect(partialWriteTrials).toBe(0);
    expect(correctTrials).toBe(20);
  }, 30000);
});
