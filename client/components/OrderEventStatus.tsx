import { useCallback, useEffect, useState } from 'react';
import { getOrderStatus } from '../api';
import type { OrderEventStatusResult } from '../types';

type Props = {
  orderId: number;
  requestKey: string;
};

export function OrderEventStatus({ orderId, requestKey }: Props) {
  const [data, setData] = useState<OrderEventStatusResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatus = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError('');
      try {
        const result = await getOrderStatus(orderId, requestKey, signal);
        if (!signal?.aborted) {
          setData(result);
        }
      } catch (err) {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : 'Could not load event status.');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [orderId, requestKey]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  return (
    <div className="order-event-status" aria-label="Order event status">
      {loading && <p role="status">Checking async event status...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && data && (
        <p>
          Event Status: <strong>{data.eventStatus}</strong>
          {data.processedAt ? ` (Processed: ${data.processedAt})` : ''}
        </p>
      )}
      <button type="button" onClick={() => void loadStatus()} disabled={loading}>
        Refresh status
      </button>
    </div>
  );
}
