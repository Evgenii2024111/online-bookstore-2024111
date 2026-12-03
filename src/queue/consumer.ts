export type ConsumerEnv = {
  DB: D1Database;
};

/**
 * Idempotently processes an order event using an atomic 3-statement D1 batch:
 * 1. Insert into processed_events (PK blocks duplicate side effects).
 * 2. Upsert daily quantity into sales_daily.
 * 3. Stamp order_events.processed_at.
 */
export async function processOrderEvent(
  env: ConsumerEnv,
  eventId: number
): Promise<'processed' | 'duplicate' | 'missing'> {
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return 'missing';
  }

  const exists = await env.DB.prepare(`SELECT id FROM order_events WHERE id = ?`)
    .bind(eventId)
    .first<{ id: number }>();
  if (!exists) {
    return 'missing';
  }

  const alreadyProcessed = await env.DB.prepare(
    `SELECT event_id FROM processed_events WHERE event_id = ?`
  )
    .bind(eventId)
    .first<{ event_id: number }>();
  if (alreadyProcessed) {
    return 'duplicate';
  }

  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO processed_events (event_id) VALUES (?)`).bind(eventId),
      env.DB.prepare(
        `
        INSERT INTO sales_daily (day, book_id, qty_sold)
        SELECT date(o.created_at), oi.book_id, oi.quantity
        FROM order_events e
        JOIN orders o ON o.id = e.order_id
        JOIN order_items oi ON oi.order_id = o.id
        WHERE e.id = ?
        ON CONFLICT(day, book_id) DO UPDATE SET qty_sold = qty_sold + excluded.qty_sold
      `
      ).bind(eventId),
      env.DB.prepare(
        `UPDATE order_events SET processed_at = COALESCE(processed_at, CURRENT_TIMESTAMP) WHERE id = ?`
      ).bind(eventId),
    ]);
    return 'processed';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('UNIQUE') || message.includes('PRIMARY KEY')) {
      return 'duplicate';
    }
    throw err;
  }
}
