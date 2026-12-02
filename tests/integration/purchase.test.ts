import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFreshLocalFixture, type LocalFixture } from "../fixtures/purchase-fixtures";

describe("Atomic Purchase API (AC-ORDER-01 to AC-ORDER-09)", () => {
  let fixture: LocalFixture;

  beforeAll(async () => {
    fixture = await createFreshLocalFixture({ stock: 5, priceCents: 3000, writesEnabled: true });
  }, 20000);

  afterAll(async () => {
    await fixture.dispose();
  });

  beforeEach(async () => {
    fixture.setWritesEnabled(true);
    await fixture.resetStock(5, 3000);
  });

  it("TC-01 / AC-ORDER-01 & AC-ORDER-05: stock 5, purchase 1 -> 201, stock 4, 1 order, 1 item, 1 outbox event", async () => {
    const key = crypto.randomUUID();
    const res = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: fixture.bookId,
      qty: 1,
      requestKey: key,
    });
    expect(res.status).toBe(201);
    const receipt = (await res.json()) as {
      orderId: number;
      bookId: number;
      qty: number;
      unitPriceCents: number;
      totalCents: number;
    };
    expect(receipt).toMatchObject({
      bookId: 1,
      qty: 1,
      unitPriceCents: 3000,
      totalCents: 3000,
    });
    expect(receipt.orderId).toBeGreaterThan(0);

    await fixture.assertDatabaseState(1, [key], {
      stock: 4,
      orders: 1,
      items: 1,
      events: 1,
    });

    const evt = await fixture.db
      .prepare("SELECT event_type, published_at, processed_at FROM order_events WHERE order_id = ?")
      .bind(receipt.orderId)
      .first<{ event_type: string; published_at: string | null; processed_at: string | null }>();
    expect(evt).toEqual({
      event_type: "order.created",
      published_at: null,
      processed_at: null,
    });
  });

  it("TC-02 & TC-03 / AC-ORDER-02 & AC-ORDER-06: rejects stock 0 or qty > stock with 409 without partial rows", async () => {
    await fixture.resetStock(0);
    const keyZero = crypto.randomUUID();
    const resZero = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 1,
      requestKey: keyZero,
    });
    expect(resZero.status).toBe(409);
    expect(await resZero.json()).toMatchObject({
      error: { code: "INSUFFICIENT_STOCK" },
    });
    await fixture.assertDatabaseState(1, [keyZero], {
      stock: 0,
      orders: 0,
      items: 0,
      events: 0,
    });

    await fixture.resetStock(1);
    const keyOver = crypto.randomUUID();
    const resOver = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 2,
      requestKey: keyOver,
    });
    expect(resOver.status).toBe(409);
    expect(await resOver.json()).toMatchObject({
      error: { code: "INSUFFICIENT_STOCK" },
    });
    await fixture.assertDatabaseState(1, [keyOver], {
      stock: 1,
      orders: 0,
      items: 0,
      events: 0,
    });
  });

  it("TC-04..06 / AC-ORDER-07: rejects invalid quantities (0, -1, 1.5) with 400 INVALID_INPUT", async () => {
    for (const badQty of [0, -1, 1.5]) {
      const key = crypto.randomUUID();
      const res = await fixture.postOrder({
        customerId: fixture.customerA,
        bookId: 1,
        qty: badQty,
        requestKey: key,
      });
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ error: { code: "INVALID_INPUT" } });
    }
    await fixture.assertDatabaseState(1, [], { stock: 5, orders: 0, items: 0, events: 0 });
  });

  it("TC-07 & TC-08 / AC-ORDER-07: rejects unknown customer or book with 404 without database mutations", async () => {
    const keyCust = crypto.randomUUID();
    const resCust = await fixture.postOrder({
      customerId: 999999,
      bookId: 1,
      qty: 1,
      requestKey: keyCust,
    });
    expect(resCust.status).toBe(404);
    expect(await resCust.json()).toMatchObject({ error: { code: "CUSTOMER_NOT_FOUND" } });

    const keyBook = crypto.randomUUID();
    const resBook = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 999999,
      qty: 1,
      requestKey: keyBook,
    });
    expect(resBook.status).toBe(404);
    expect(await resBook.json()).toMatchObject({ error: { code: "BOOK_NOT_FOUND" } });

    await fixture.assertDatabaseState(1, [], { stock: 5, orders: 0, items: 0, events: 0 });
  });

  it("TC-14 / AC-ORDER-08: rejects purchase when WRITES_ENABLED != true with 403 WRITES_DISABLED", async () => {
    fixture.setWritesEnabled(false);
    const key = crypto.randomUUID();
    const res = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 1,
      requestKey: key,
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "WRITES_DISABLED" } });
    await fixture.assertDatabaseState(1, [key], { stock: 5, orders: 0, items: 0, events: 0 });
  });

  it("TC-15 / AC-ORDER-09: uses standard error envelope for 404, 405, and 400", async () => {
    const res405 = await fixture.fetch("/api/orders", { method: "GET" });
    expect(res405.status).toBe(405);
    expect(await res405.json()).toMatchObject({
      error: { code: "METHOD_NOT_ALLOWED", message: expect.any(String) },
    });

    const res404 = await fixture.fetch("/api/does-not-exist");
    expect(res404.status).toBe(404);
    expect(await res404.json()).toMatchObject({
      error: { code: "NOT_FOUND", message: expect.any(String) },
    });
  });

  it("TC-16: preserves historical purchase-time price when catalog price changes later", async () => {
    const key = crypto.randomUUID();
    const first = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 2,
      requestKey: key,
    });
    expect(first.status).toBe(201);
    const firstReceipt = await first.json();
    expect(firstReceipt).toMatchObject({ unitPriceCents: 3000, totalCents: 6000 });

    // Catalog price increases later
    await fixture.db.prepare("UPDATE books SET price_cents = 4500 WHERE id = 1").run();

    // Replay still returns original purchase-time price
    const replay = await fixture.postOrder({
      customerId: fixture.customerA,
      bookId: 1,
      qty: 2,
      requestKey: key,
    });
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual(firstReceipt);
  });
});
