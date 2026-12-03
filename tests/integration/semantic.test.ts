import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFreshLocalFixture, type LocalFixture } from '../fixtures/purchase-fixtures';

function fakeVector(fill = 0.1): number[] {
  return Array.from({ length: 384 }, () => fill);
}

describe('Session 3: Semantic Search (/api/books/semantic)', () => {
  let fx: LocalFixture;

  beforeEach(async () => {
    fx = await createFreshLocalFixture();
  });

  afterEach(async () => {
    await fx.dispose();
  });

  it('SEM-T01: rejects empty or invalid query and limit with 400 INVALID_INPUT', async () => {
    const r1 = await fx.fetch('/api/books/semantic?q=');
    expect(r1.status).toBe(400);
    const r2 = await fx.fetch('/api/books/semantic?q=sql&limit=99');
    expect(r2.status).toBe(400);
    const r3 = await fx.fetch(`/api/books/semantic?q=${'a'.repeat(201)}`);
    expect(r3.status).toBe(400);
  });

  it('SEM-T02/03/04: embeds query, filters minScore & stale/invalid IDs, hydrates live D1 books', async () => {
    const ai = {
      run: async () => ({ data: [fakeVector(0.25)] }),
    };
    const vectorize = {
      query: async () => ({
        matches: [
          { id: '2', score: 0.91 },
          { id: 'bad-id', score: 0.99 },
          { id: '99999', score: 0.88 }, // stale vector not in D1
          { id: '1', score: 0.2 }, // below minScore 0.35
        ],
      }),
    };

    const res = await fx.fetch(
      '/api/books/semantic?q=database%20normalization&limit=5',
      undefined,
      { AI: ai, VECTORIZE: vectorize }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      books: Array<{ id: number; title: string; score: number }>;
      mode: string;
    };
    expect(body.mode).toBe('semantic');
    expect(body.books.length).toBe(1);
    expect(body.books[0].id).toBe(2);
    expect(body.books[0].score).toBeCloseTo(0.91);
  });

  it('SEM-T05: returns 503 DEPENDENCY_UNAVAILABLE when AI or Vectorize fails', async () => {
    const res = await fx.fetch('/api/books/semantic?q=databases', undefined, {
      AI: {
        run: async () => {
          throw new Error('AI outage');
        },
      },
      VECTORIZE: { query: async () => ({ matches: [] }) },
    });
    expect(res.status).toBe(503);
  });

  it('AC-SEC-01: returns 429 RATE_LIMITED before calling AI when quota exceeded', async () => {
    let aiCalled = false;
    const res = await fx.fetch('/api/books/semantic?q=databases', undefined, {
      AI_LIMITER: { limit: async () => ({ success: false }) },
      AI: {
        run: async () => {
          aiCalled = true;
          return { data: [fakeVector()] };
        },
      },
      VECTORIZE: { query: async () => ({ matches: [] }) },
    });
    expect(res.status).toBe(429);
    expect(aiCalled).toBe(false);
  });
});
