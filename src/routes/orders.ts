import { apiError, writesAllowed } from '../http';
import { publishOrderEvent } from '../services/outbox';
import { createPurchase, validatePurchaseInput } from '../services/purchase';

type OrderEnv = {
  DB: D1Database;
  ORDER_QUEUE?: Queue;
  WRITES_ENABLED?: string;
};

type OrderStatusRow = {
  orderId: number;
  status: string;
  publishedAt: string | null;
  processedAt: string | null;
};

export async function handleOrder(
  request: Request,
  env: OrderEnv,
  ctx?: ExecutionContext
): Promise<Response> {
  // 1. Check the write guard.
  if (!writesAllowed(env.WRITES_ENABLED)) {
    return apiError(403, 'WRITES_DISABLED', 'Purchases and other writes are disabled.');
  }

  // 2. Parse the JSON request body.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError(400, 'INVALID_INPUT', 'Invalid JSON body.');
  }

  // 3. Validate purchase payload.
  const input = validatePurchaseInput(rawBody);
  if (!input) {
    return apiError(400, 'INVALID_INPUT', 'Invalid purchase input.');
  }

  // 4. Execute atomic purchase service and enqueue event post-commit.
  try {
    const response = await createPurchase(env.DB, input);
    if (response.status === 201 && env.ORDER_QUEUE) {
      try {
        const body = (await response.clone().json()) as { orderId?: number };
        if (typeof body.orderId === 'number') {
          const eventRow = await env.DB.prepare(
            `SELECT id FROM order_events WHERE order_id = ? ORDER BY id DESC LIMIT 1`
          )
            .bind(body.orderId)
            .first<{ id: number }>();
          if (eventRow) {
            const task = publishOrderEvent(env, eventRow.id);
            if (ctx) {
              ctx.waitUntil(task);
            } else {
              await task;
            }
          }
        }
      } catch (err) {
        console.error('Post-commit queue dispatch skipped', err);
      }
    }
    return response;
  } catch (err) {
    console.error('Order service failed', err);
    return apiError(500, 'INTERNAL_ERROR', 'Purchase could not be completed.');
  }
}

/**
 * Returns async event processing status for an order.
 * Enforces X-Request-Key anti-enumeration: missing order, missing key, or mismatch -> 404.
 */
export async function getOrderStatus(
  request: Request,
  env: { DB: D1Database },
  orderIdParam: string
): Promise<Response> {
  const orderId = Number(orderIdParam);
  if (!/^[1-9]\d*$/.test(orderIdParam) || !Number.isSafeInteger(orderId)) {
    return apiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }

  const requestKey = request.headers.get('X-Request-Key')?.trim() ?? '';
  if (!requestKey) {
    return apiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }

  const row = await env.DB.prepare(
    `
    SELECT
      o.id AS orderId,
      o.status AS status,
      e.published_at AS publishedAt,
      e.processed_at AS processedAt
    FROM orders o
    LEFT JOIN order_events e ON e.order_id = o.id
    WHERE o.id = ? AND o.request_key = ?
    ORDER BY e.id DESC
    LIMIT 1
  `
  )
    .bind(orderId, requestKey)
    .first<OrderStatusRow>();

  if (!row) {
    return apiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }

  const eventStatus = row.processedAt
    ? 'processed'
    : row.publishedAt
      ? 'published'
      : 'queued';

  return Response.json(
    {
      orderId: row.orderId,
      status: row.status,
      eventStatus,
      publishedAt: row.publishedAt,
      processedAt: row.processedAt,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
