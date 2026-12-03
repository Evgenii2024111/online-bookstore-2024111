import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SemanticSearch } from '../../client/components/SemanticSearch';

describe('SemanticSearch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders semantic search results', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          query: 'sql',
          mode: 'semantic',
          books: [
            {
              id: 2,
              title: 'Database Design',
              author: 'B. Lee',
              priceCents: 2499,
              stock: 8,
              score: 0.92,
            },
          ],
        }),
        { status: 200 }
      )
    );

    render(<SemanticSearch />);
    fireEvent.change(screen.getByLabelText(/describe what you want to learn/i), {
      target: { value: 'sql' },
    });
    fireEvent.click(screen.getByRole('button', { name: /semantic search/i }));

    await waitFor(() => {
      expect(screen.getByText('Database Design')).toBeTruthy();
      expect(screen.getByText(/92%/)).toBeTruthy();
    });
  });

  it('aborts in-flight semantic request on unmount', async () => {
    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      capturedSignal = init?.signal ?? undefined;
      return new Promise(() => {});
    });

    const { unmount } = render(<SemanticSearch />);
    fireEvent.change(screen.getByLabelText(/describe what you want to learn/i), {
      target: { value: 'cloud' },
    });
    fireEvent.click(screen.getByRole('button', { name: /semantic search/i }));

    expect(capturedSignal?.aborted).toBe(false);
    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
