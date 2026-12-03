export type OutboxEnv = {
  DB: D1Database;
  ORDER_QUEUE?: Queue;
};

type UnpublishedEvent = {
  id: number;
};

/**
 * Publishes a single order_events row to ORDER_QUEUE and marks published_at.
 * Returns true if published, false otherwise. Never throws to callers.
 */
export async function publishOrderEvent(env: OutboxEnv, eventId: number): Promise<boolean> {
  if (!env.ORDER_QUEUE) return false;
  try {
    await env.ORDER_QUEUE.send({ eventId });
    await env.DB.prepare(
      `UPDATE order_events SET published_at = COALESCE(published_at, CURRENT_TIMESTAMP) WHERE id = ?`
    )
      .bind(eventId)
      .run();
    return true;
  } catch (err) {
    console.error('Outbox publish failed', { eventId, err });
    return false;
  }
}

/**
 * Cron-driven safety net: drains up to 50 unpublished order_events rows.
 */
export async function drainOutbox(env: OutboxEnv): Promise<{ scanned: number; published: number }> {
  if (!env.ORDER_QUEUE) return { scanned: 0, published: 0 };
  const { results } = await env.DB.prepare(
    `SELECT id FROM order_events WHERE published_at IS NULL ORDER BY id ASC LIMIT 50`
  ).all<UnpublishedEvent>();

  let published = 0;
  for (const row of results) {
    if (await publishOrderEvent(env, row.id)) {
      published += 1;
    }
  }
  return { scanned: results.length, published };
}
