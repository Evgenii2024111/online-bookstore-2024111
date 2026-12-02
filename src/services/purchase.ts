import { apiError } from "../http";

export { apiError };

export type Purchase = {
  customerId: number;
  bookId: number;
  qty: number;
  requestKey: string;
};

type StoredOrder = {
  orderId: number;
  customerId: number;
  bookId: number;
  qty: number;
  unitPriceCents: number;
};

export function validatePurchaseInput(value: unknown): Purchase | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const body = value as Partial<Purchase>;
  const positiveInteger = (n: unknown): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && n > 0;

  if (
    !positiveInteger(body.customerId) ||
    !positiveInteger(body.bookId) ||
    !positiveInteger(body.qty) ||
    typeof body.requestKey !== "string" ||
    body.requestKey.length < 1 ||
    body.requestKey.length > 128 ||
    body.requestKey.trim() !== body.requestKey
  ) {
    return null;
  }

  return {
    customerId: body.customerId,
    bookId: body.bookId,
    qty: body.qty,
    requestKey: body.requestKey,
  };
}

async function findOrder(db: D1Database, requestKey: string): Promise<StoredOrder | null> {
  return db
    .prepare(
      `
      SELECT
        o.id AS orderId,
        o.user_id AS customerId,
        i.book_id AS bookId,
        i.quantity AS qty,
        i.price_cents AS unitPriceCents
      FROM orders o
      JOIN order_items i ON i.order_id = o.id
      WHERE o.request_key = ?
    `
    )
    .bind(requestKey)
    .first<StoredOrder>();
}

function receiptResponse(order: StoredOrder, status: number): Response {
  return Response.json(
    {
      orderId: order.orderId,
      bookId: order.bookId,
      qty: order.qty,
      unitPriceCents: order.unitPriceCents,
      totalCents: order.qty * order.unitPriceCents,
    },
    { status }
  );
}

function samePayload(order: StoredOrder, input: Purchase): boolean {
  return (
    order.customerId === input.customerId &&
    order.bookId === input.bookId &&
    order.qty === input.qty
  );
}

export async function createPurchase(db: D1Database, input: Purchase): Promise<Response> {
  const { customerId, bookId, qty, requestKey } = input;

  // 1. Idempotency pre-check
  const existing = await findOrder(db, requestKey);
  if (existing) {
    return samePayload(existing, input)
      ? receiptResponse(existing, 200)
      : apiError(409, "IDEMPOTENCY_CONFLICT", "Request key belongs to another purchase.");
  }

  try {
    // 2. Atomic four-statement D1 batch transaction
    await db.batch([
      // SQL 1: Create order (uses authoritative D1 book price for total_cents)
      db
        .prepare(
          `
          INSERT INTO orders (user_id, request_key, total_cents)
          VALUES (
            ?,
            ?,
            COALESCE((SELECT price_cents * ? FROM books WHERE id = ?), 0)
          )
        `
        )
        .bind(customerId, requestKey, qty, bookId),

      // SQL 2: Reduce stock unconditionally so CHECK (stock >= 0) enforces atomicity
      db
        .prepare(
          `
          UPDATE books
          SET stock = stock - ?
          WHERE id = ?
        `
        )
        .bind(qty, bookId),

      // SQL 3: Persist order_items with historical purchase-time unit price
      db
        .prepare(
          `
          INSERT INTO order_items (order_id, book_id, quantity, price_cents)
          SELECT
            o.id,
            ?,
            ?,
            (SELECT price_cents FROM books WHERE id = ?)
          FROM orders o
          WHERE o.request_key = ?
        `
        )
        .bind(bookId, qty, bookId, requestKey),

      // SQL 4: Transactional outbox event
      db
        .prepare(
          `
          INSERT INTO order_events (order_id, event_type, payload)
          SELECT
            id,
            'order.created',
            json_object('orderId', id, 'customerId', ?, 'bookId', ?, 'qty', ?)
          FROM orders
          WHERE request_key = ?
        `
        )
        .bind(customerId, bookId, qty, requestKey),
    ]);
  } catch (err) {
    // 3. Post-rollback diagnostics (concurrent duplicate key, missing FK, or stock failure)
    const committed = await findOrder(db, requestKey);
    if (committed) {
      return samePayload(committed, input)
        ? receiptResponse(committed, 200)
        : apiError(409, "IDEMPOTENCY_CONFLICT", "Request key belongs to another purchase.");
    }

    const book = await db
      .prepare("SELECT stock FROM books WHERE id = ?")
      .bind(bookId)
      .first<{ stock: number }>();
    if (!book) {
      return apiError(404, "BOOK_NOT_FOUND", "Book not found.");
    }

    const customer = await db
      .prepare("SELECT id FROM users WHERE id = ?")
      .bind(customerId)
      .first();
    if (!customer) {
      return apiError(404, "CUSTOMER_NOT_FOUND", "Customer not found.");
    }

    if (book.stock < qty) {
      return apiError(409, "INSUFFICIENT_STOCK", `Only ${book.stock} copies available.`);
    }

    console.error("Purchase batch failed", err);
    return apiError(500, "INTERNAL_ERROR", "Purchase could not be completed.");
  }

  // 4. Retrieve committed order receipt
  const order = await findOrder(db, requestKey);
  if (!order) {
    return apiError(500, "INTERNAL_ERROR", "Order receipt could not be retrieved.");
  }
  return receiptResponse(order, 201);
}
