import { describe, it, expect } from "vitest";

const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:8787";

describe("Catalog and Search API", () => {
  it("AC-SEARCH-01: searches database books", async () => {
    const response = await fetch(`${BASE}/api/books/search?q=database`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { books: { id: number; title: string; author: string }[] };
    expect(body.books.length).toBeGreaterThan(0);
    expect(body.books.map((book) => book.id)).toContain(2);
    for (const b of body.books) {
      const match = b.title.toLowerCase().includes('database') || b.author.toLowerCase().includes('database');
      expect(match).toBe(true);
    }
  });

  it("AC-SEARCH-02: ignores English case", async () => {
    const lower = await fetch(`${BASE}/api/books/search?q=database`);
    const upper = await fetch(`${BASE}/api/books/search?q=DATABASE`);
    expect(lower.status).toBe(200);
    expect(upper.status).toBe(200);
    expect(await upper.json()).toEqual(await lower.json());
  });

  it("AC-SEARCH-03: returns empty results", async () => {
    const response = await fetch(`${BASE}/api/books/search?q=unknownxyz`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ books: [] });
  });

  it("AC-SEARCH-04: limits results to at most 10 books", async () => {
    const response = await fetch(`${BASE}/api/books/search?q=e`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { books: { id: number }[] };
    expect(body.books.length).toBeLessThanOrEqual(10);
  });

  it("AC-SEARCH-05: rejects empty queries", async () => {
    const response = await fetch(`${BASE}/api/books/search?q=`);
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("INVALID_INPUT");
  });

  it("AC-SEARCH-06: returns same results with padding", async () => {
    const normal = await fetch(`${BASE}/api/books/search?q=database`);
    const padded = await fetch(`${BASE}/api/books/search?q=%20%20database%20%20`);
    expect(normal.status).toBe(200);
    expect(padded.status).toBe(200);
    expect(await padded.json()).toEqual(await normal.json());
  });
});
