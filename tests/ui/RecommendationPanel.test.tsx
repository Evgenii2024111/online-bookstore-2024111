import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecommendationPanel } from '../../client/components/RecommendationPanel';

describe('RecommendationPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays D1-hydrated recommendation cards and handles rate limit error', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            query: 'cloud',
            recommendations: [
              {
                bookId: 1,
                title: 'Cloud Systems',
                author: 'A. Tan',
                priceCents: 2999,
                stock: 5,
                score: 0.88,
                reason: 'Covers distributed cloud architectures.',
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { code: 'RATE_LIMITED', message: 'Too many AI requests.' },
          }),
          { status: 429 }
        )
      );

    render(<RecommendationPanel />);
    fireEvent.change(screen.getByLabelText(/ask for a grounded catalog recommendation/i), {
      target: { value: 'cloud' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));

    await waitFor(() => {
      expect(screen.getByText('Cloud Systems')).toBeTruthy();
      expect(screen.getByText(/Covers distributed cloud architectures/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /get recommendations/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Too many AI requests');
    });
  });
});
