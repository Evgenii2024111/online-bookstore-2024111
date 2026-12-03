import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { processOrderEvent } from '../../src/queue/consumer';
import { drainOutbox } from '../../src/services/outbox';
import { createFreshLocalFixture, type LocalFixture } from '../fixtures/purchase-fixtures';

describe('Session 3: Outbox, Idempotent Queue Consumer, Cron & Order Status', () => {
  let fx: LocalFixture;

  beforeEach(async () => {
    fx = await createFreshLocalFixture({ stock: 10, priceCents: 2500 });
  });

  afterEach(async () => {
    await fx.dispose();
  });

  it('AC-EVT-01: keeps HTTP 201 when queue publish fails', async () => {
    const failingQueue = {
      send: async () => {
        throw new Error('Queue temporarily unreachable');
      },
    };
    const res = await fx.fetch(
      '/api/orders',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: fx.customerA,
          bookId: fx.bookId,
          qty: 2,
          requestKey: 'evt-fail-1',
        }),
      },
      { ORDER_QUEUE: failingQueue }
    );
    expect(res.status).toBe(201);

    const row = await fx.db
      .prepare('SELECT id, published_at, processed_at FROM order_events ORDER BY id DESC LIMIT 1')
      .first<{ id: number; published_at: string | null; processed_at: string | null }>();
    expect(row).not.toBeNull();
    expect(row?.published_at).toBeNull();
    expect(row?.processed_at).toBeNull();
  });

  it('AC-EVT-02/03/04: cron drainOutbox + idempotent consumer + sales_daily reconciliation', async () => {
    const sent: Array<{ eventId: number }> = [];
    const mockQueue = {
      send: async (msg: { eventId: number }) => {
        sent.push(msg);
      },
    };

    const orderRes = await fx.postOrder({
      customerId: fx.customerA,
      bookId: fx.bookId,
      qty: 3,
      requestKey: 'evt-ok-1',
    });
    expect(orderRes.status).toBe(201);
    const receipt = (await orderRes.json()) as { orderId: number };

    // Cron drains unpublished event
    const drained = await drainOutbox({ DB: fx.db, ORDER_QUEUE: mockQueue as unknown as Queue });
    expect(drained.scanned).toBe(1);
    expect(drained.published).toBe(1);
    expect(sent.length).toBe(1);

    const eventId = sent[0].eventId;
    const first = await processOrderEvent({ DB: fx.db }, eventId);
    expect(first).toBe('processed');

    // Replay the exact same event -> idempotent no-op, no double-count
    const replay = await processOrderEvent({ DB: fx.db }, eventId);
    expect(replay).toBe('duplicate');

    const sales = await fx.db
      .prepare('SELECT SUM(qty_sold) AS total FROM sales_daily')
      .first<{ total: number }>();
    const items = await fx.db
      .prepare('SELECT SUM(quantity) AS total FROM order_items')
      .first<{ total: number }>();
    expect(sales?.total).toBe(3);
    expect(sales?.total).toBe(items?.total);

    // AC-EVT-05: Order status endpoint enforces X-Request-Key anti-enumeration
    const noHeader = await fx.fetch(`/api/orders/${receipt.orderId}/status`);
    expect(noHeader.status).toBe(404);

    const wrongKey = await fx.fetch(`/api/orders/${receipt.orderId}/status`, {
      headers: { 'X-Request-Key': 'wrong-key' },
    });
    expect(wrongKey.status).toBe(404);

    const missingOrder = await fx.fetch('/api/orders/99999/status', {
      headers: { 'X-Request-Key': 'evt-ok-1' },
    });
    expect(missingOrder.status).toBe(404);

    const valid = await fx.fetch(`/api/orders/${receipt.orderId}/status`, {
      headers: { 'X-Request-Key': 'evt-ok-1' },
    });
    expect(valid.status).toBe(200);
    const statusJson = (await valid.json()) as {
      orderId: number;
      eventStatus: string;
      processedAt: string | null;
    };
    expect(statusJson.orderId).toBe(receipt.orderId);
    expect(statusJson.eventStatus).toBe('processed');
    expect(statusJson.processedAt).not.toBeNull();
  });
});
