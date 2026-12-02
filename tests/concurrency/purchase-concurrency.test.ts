import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFreshLocalFixture, type LocalFixture } from "../fixtures/purchase-fixtures";

describe("Concurrent Purchase Protection (AC-ORDER-03 / TC-18)", () => {
  let fixture: LocalFixture;

  beforeAll(async () => {
    fixture = await createFreshLocalFixture({ stock: 1 });
  }, 20000);

  afterAll(async () => {
    await fixture.dispose();
  });

  it("prevents overselling across 20 independent concurrent trials at stock = 1", async () => {
    let successfulOrders = 0;
    let rejectedRequests = 0;

    for (let trial = 0; trial < 20; trial++) {
      await fixture.resetStock(1);

      const a = {
        customerId: fixture.customerA,
        bookId: fixture.bookId,
        qty: 1,
        requestKey: crypto.randomUUID(),
      };
      const b = {
        customerId: fixture.customerB,
        bookId: fixture.bookId,
        qty: 1,
        requestKey: crypto.randomUUID(),
      };

      const results = await Promise.all([fixture.postOrder(a), fixture.postOrder(b)]);
      const statuses = results.map((r) => r.status).sort((x, y) => x - y);
      expect(statuses).toEqual([201, 409]);

      const failed = results.find((r) => r.status === 409)!;
      const errBody = (await failed.json()) as { error: { code: string } };
      expect(errBody.error.code).toBe("INSUFFICIENT_STOCK");

      await fixture.assertDatabaseState(fixture.bookId, [a.requestKey, b.requestKey], {
        stock: 0,
        orders: 1,
        items: 1,
        events: 1,
      });

      successfulOrders += 1;
      rejectedRequests += 1;
      console.log(`Trial ${trial + 1}/20: PASS`);
    }

    expect(successfulOrders).toBe(20);
    expect(rejectedRequests).toBe(20);
  }, 30000);
});
