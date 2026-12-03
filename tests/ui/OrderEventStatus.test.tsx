import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderEventStatus } from '../../client/components/OrderEventStatus';

describe('OrderEventStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches status with X-Request-Key and refreshes on click', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            orderId: 42,
            status: 'completed',
            eventStatus: 'queued',
            publishedAt: null,
            processedAt: null,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            orderId: 42,
            status: 'completed',
            eventStatus: 'processed',
            publishedAt: '2026-12-03 12:00:00',
            processedAt: '2026-12-03 12:00:02',
          }),
          { status: 200 }
        )
      );

    render(<OrderEventStatus orderId={42} requestKey="req-key-42" />);

    await waitFor(() => {
      expect(screen.getByText(/queued/i)).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders/42/status',
      expect.objectContaining({
        headers: { 'X-Request-Key': 'req-key-42' },
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /refresh status/i }));

    await waitFor(() => {
      expect(screen.getByText('processed')).toBeTruthy();
    });
  });
});
