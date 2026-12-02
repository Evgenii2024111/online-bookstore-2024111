import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFreshLocalFixture, type LocalFixture } from "../fixtures/purchase-fixtures";

describe("Idempotent Retries and Payload Conflict Protection (AC-ORDER-04)", () => {
  let fixture: LocalFixture;

  beforeAll(async () => {
    fixture = await createFreshLocalFixture({ stock: 5, priceCents: 3000 });
  }, 20000);

  afterAll(async () => {
    await fixture.dispose();
  });

  beforeEach(async () => {
    await fixture.resetStock(5, 3000);
  });

  it("TC-09: returns HTTP 200 and identical receipt when retrying same requestKey + payload", async () => {
    const input = {
      customerId: fixture.customerA,
      bookId: fixture.bookId,
      qty: 1,
      requestKey: crypto.randomUUID(),
    };

    const first = await fixture.postOrder(input);
    const second = await fixture.postOrder(input);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual(await first.json());

    await fixture.assertDatabaseState(fixture.bookId, [input.requestKey], {
      stock: 4,
      orders: 1,
      items: 1,
      events: 1,
    });
  });

  it("TC-10 & TC-11: returns HTTP 409 IDEMPOTENCY_CONFLICT when reusing requestKey with changed qty, customer, or book", async () => {
    const key = crypto.randomUUID();
    const first = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 1,
      requestKey: key,
    });
    expect(first.status).toBe(201);

    // Changed quantity
    const diffQty = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 2,
      requestKey: key,
    });
    expect(diffQty.status).toBe(409);
    expect(await diffQty.json()).toMatchObject({ error: { code: "IDEMPOTENCY_CONFLICT" } });

    // Changed customer
    const diffCustomer = await fixture.postOrder({
      customerId: fixture.customerB,
      bookId: 1,
      qty: 1,
      requestKey: key,
    });
    expect(diffCustomer.status).toBe(409);
    expect(await diffCustomer.json()).toMatchObject({ error: { code: "IDEMPOTENCY_CONFLICT" } });

    // Changed book
    const diffBook = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 2,
      qty: 1,
      requestKey: key,
    });
    expect(diffBook.status).toBe(409);
    expect(await diffBook.json()).toMatchObject({ error: { code: "IDEMPOTENCY_CONFLICT" } });

    await fixture.assertDatabaseState(1, [key], {
      stock: 4,
      orders: 1,
      items: 1,
      events: 1,
    });
  });

  it("handles simultaneous identical-key requests cleanly without creating two orders", async () => {
    const input = {
      customerId: fixture.customerA,
      bookId: 1,
      qty: 1,
      requestKey: crypto.randomUUID(),
    };

    const [r1, r2] = await Promise.all([fixture.postOrder(input), fixture.postOrder(input)]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 201]);

    const body1 = await r1.json();
    const body2 = await r2.json();
    expect(body2).toEqual(body1);

    await fixture.assertDatabaseState(1, [input.requestKey], {
      stock: 4,
      orders: 1,
      items: 1,
      events: 1,
    });
  });
});
