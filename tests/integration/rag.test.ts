import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateRecommendations } from '../../src/services/recommendation';
import { createFreshLocalFixture, type LocalFixture } from '../fixtures/purchase-fixtures';

function fakeVector(fill = 0.2): number[] {
  return Array.from({ length: 384 }, () => fill);
}

describe('Session 3: Grounded RAG Recommendations (/api/recommendations)', () => {
  let fx: LocalFixture;

  beforeEach(async () => {
    fx = await createFreshLocalFixture({ stock: 7, priceCents: 1999 });
  });

  afterEach(async () => {
    await fx.dispose();
  });

  it('RAG-T01: validateRecommendations strips fabricated bookIds', () => {
    const raw = JSON.stringify([
      { bookId: 1, reason: 'Real catalog book' },
      { bookId: 999, reason: 'Hallucinated book' },
      { bookId: 'not-a-num', reason: 'Invalid' },
    ]);
    const valid = validateRecommendations(raw, new Set([1, 2]));
    expect(valid).toEqual([{ bookId: 1, reason: 'Real catalog book' }]);
  });

  it('RAG-T02: skips LLM and returns empty array when retrieval finds no matches', async () => {
    let llmCalled = false;
    const res = await fx.fetch(
      '/api/recommendations',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'quantum underwater basketry', limit: 3 }),
      },
      {
        AI: {
          run: async (model: string) => {
            if (model.includes('llama')) llmCalled = true;
            return { data: [fakeVector()] };
          },
        },
        VECTORIZE: { query: async () => ({ matches: [] }) },
      }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { recommendations: unknown[]; note?: string };
    expect(body.recommendations).toEqual([]);
    expect(llmCalled).toBe(false);
  });

  it('RAG-T03/04: filters hallucinated IDs and re-hydrates live D1 price & stock', async () => {
    const res = await fx.fetch(
      '/api/recommendations',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'relational database books', limit: 3 }),
      },
      {
        AI: {
          run: async (model: string) => {
            if (model.includes('bge-small')) {
              return { data: [fakeVector()] };
            }
            return {
              response: JSON.stringify([
                { bookId: 1, reason: 'Great intro to SQL and cloud.' },
                { bookId: 999, reason: 'Fabricated book that must be dropped.' },
              ]),
            };
          },
        },
        VECTORIZE: {
          query: async () => ({ matches: [{ id: '1', score: 0.89 }] }),
        },
      }
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      recommendations: Array<{ bookId: number; priceCents: number; stock: number; reason: string }>;
    };
    expect(body.recommendations.length).toBe(1);
    expect(body.recommendations[0].bookId).toBe(1);
    expect(body.recommendations[0].priceCents).toBe(1999);
    expect(body.recommendations[0].stock).toBe(7);
  });

  it('AC-SEC-01: enforces 429 RATE_LIMITED before calling AI', async () => {
    let aiCalled = false;
    const res = await fx.fetch(
      '/api/recommendations',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'databases' }),
      },
      {
        AI_LIMITER: { limit: async () => ({ success: false }) },
        AI: {
          run: async () => {
            aiCalled = true;
            return { data: [fakeVector()] };
          },
        },
      }
    );
    expect(res.status).toBe(429);
    expect(aiCalled).toBe(false);
  });
});
