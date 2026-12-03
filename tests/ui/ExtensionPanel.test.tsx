import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExtensionPanel } from '../../client/components/ExtensionPanel';

describe('ExtensionPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads courses, shows required textbooks by default, and toggles ?all=true', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            courses: [{ id: 2, courseCode: 'CS301', courseName: 'Database Systems' }],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            course: { id: 2, courseCode: 'CS301', courseName: 'Database Systems' },
            books: [
              {
                id: 2,
                title: 'Database Design',
                author: 'B. Lee',
                priceCents: 2499,
                stock: 8,
                required: true,
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            course: { id: 2, courseCode: 'CS301', courseName: 'Database Systems' },
            books: [
              {
                id: 2,
                title: 'Database Design',
                author: 'B. Lee',
                priceCents: 2499,
                stock: 8,
                required: true,
              },
              {
                id: 5,
                title: 'SQL Performance',
                author: 'E. Wu',
                priceCents: 3100,
                stock: 4,
                required: false,
              },
            ],
          }),
          { status: 200 }
        )
      );

    render(<ExtensionPanel />);

    await waitFor(() => {
      expect(screen.getByText('Database Design')).toBeTruthy();
    });
    expect(screen.queryByText('SQL Performance')).toBeNull();

    fireEvent.click(screen.getByRole('checkbox'));

    await waitFor(() => {
      expect(screen.getByText('SQL Performance')).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/courses/2/books?all=true',
      expect.any(Object)
    );
  });
});
