import type { Purchase } from "../../src/services/purchase";

/**
 * Intentionally UNSAFE non-transactional purchase used strictly for
 * Negative Control Experiments A (no CHECK) and B (CHECK without DB.batch).
 * NEVER import into production src/.
 */
export async function unsafePurchase(
  db: D1Database,
  input: Purchase,
  afterReadBarrier?: () => Promise<void>
): Promise<number> {
  // Step 1: Read current stock outside any transaction
  const book = await db
    .prepare("SELECT stock, price_cents FROM books WHERE id = ?")
    .bind(input.bookId)
    .first<{ stock: number; price_cents: number }>();

  if (afterReadBarrier) {
    await afterReadBarrier();
  }

  // Step 2: Non-atomic stock check
  if (!book || book.stock < input.qty) {
    return 409;
  }

  try {
    // Step 3: Separate INSERT into orders (commits before stock deduction!)
    await db
      .prepare(
        "INSERT INTO orders (user_id, request_key, total_cents) VALUES (?, ?, ?)"
      )
      .bind(input.customerId, input.requestKey, book.price_cents * input.qty)
      .run();

    // Step 4: Separate stock UPDATE (may go negative without CHECK, or fail leaving orphaned order with CHECK!)
    await db
      .prepare("UPDATE books SET stock = stock - ? WHERE id = ?")
      .bind(input.qty, input.bookId)
      .run();

    // Step 5: Separate order_items & order_events writes
    await db
      .prepare(
        `INSERT INTO order_items (order_id, book_id, quantity, price_cents)
         SELECT id, ?, ?, ? FROM orders WHERE request_key = ?`
      )
      .bind(input.bookId, input.qty, book.price_cents, input.requestKey)
      .run();

    await db
      .prepare(
        `INSERT INTO order_events (order_id, event_type)
         SELECT id, 'order.created' FROM orders WHERE request_key = ?`
      )
      .bind(input.requestKey)
      .run();

    return 201;
  } catch {
    return 409;
  }
}
