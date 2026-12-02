import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFreshLocalFixture, type LocalFixture } from "../fixtures/purchase-fixtures";

describe("FTS5 Search and Trigger Synchronization (TC-17)", () => {
  let fixture: LocalFixture;

  beforeAll(async () => {
    fixture = await createFreshLocalFixture({ stock: 5 });
  }, 20000);

  afterAll(async () => {
    await fixture.dispose();
  });

  it("supports mode=fts search returning authoritative stock and prices", async () => {
    const res = await fixture.fetch("/api/books/search?q=database&mode=fts");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { books: { id: number; title: string; stock: number }[] };
    expect(body.books.length).toBeGreaterThan(0);
    expect(body.books.some((b) => b.id === 2 && b.title === "Database Design")).toBe(true);
  });

  it("preserves Session 1 LIKE search behavior by default", async () => {
    const resDefault = await fixture.fetch("/api/books/search?q=database");
    const resLike = await fixture.fetch("/api/books/search?q=database&mode=like");
    expect(resDefault.status).toBe(200);
    expect(resLike.status).toBe(200);
    expect(await resLike.json()).toEqual(await resDefault.json());
  });

  it("rejects empty queries and unsupported search modes with 400 INVALID_INPUT", async () => {
    const resEmpty = await fixture.fetch("/api/books/search?q=%20%20&mode=fts");
    expect(resEmpty.status).toBe(400);
    expect(await resEmpty.json()).toMatchObject({ error: { code: "INVALID_INPUT" } });

    const resBadMode = await fixture.fetch("/api/books/search?q=database&mode=invalid");
    expect(resBadMode.status).toBe(400);
    expect(await resBadMode.json()).toMatchObject({ error: { code: "INVALID_INPUT" } });

    const resPunct = await fixture.fetch("/api/books/search?q=!!!&mode=fts");
    expect(resPunct.status).toBe(200);
    expect(await resPunct.json()).toEqual({ books: [] });
  });

  it("synchronizes FTS5 on INSERT, UPDATE, DELETE and keeps stock live", async () => {
    // 1. Backfill check on seeded row
    const seeded = await fixture.fetch("/api/books/search?q=database%20design&mode=fts");
    expect(seeded.status).toBe(200);
    expect(((await seeded.json()) as { books: { id: number }[] }).books.map((b) => b.id)).toContain(2);

    // 2. INSERT -> Quantum Database
    await fixture.db
      .prepare(
        `INSERT INTO books (id, category_id, isbn, title, author, description, price_cents, stock)
         VALUES (99, 1, '9789999999999', 'Quantum Database', 'Z. Tester', 'Relational theory notes.', 4500, 5)`
      )
      .run();

    const afterInsert = await fixture.fetch("/api/books/search?q=quantum&mode=fts");
    const insertBody = (await afterInsert.json()) as { books: { id: number; stock: number }[] };
    expect(insertBody.books.map((b) => b.id)).toEqual([99]);

    // 3. Stock update -> search returns updated stock 4
    await fixture.db.prepare("UPDATE books SET stock = 4 WHERE id = 99").run();
    const afterStock = await fixture.fetch("/api/books/search?q=quantum&mode=fts");
    const stockBody = (await afterStock.json()) as { books: { id: number; stock: number }[] };
    expect(stockBody.books[0]?.stock).toBe(4);

    // 4. UPDATE title -> Distributed Theory (quantum disappears, distributed matches)
    await fixture.db
      .prepare("UPDATE books SET title = 'Distributed Theory' WHERE id = 99")
      .run();

    const oldTerm = await fixture.fetch("/api/books/search?q=quantum&mode=fts");
    expect((await oldTerm.json()) as { books: unknown[] }).toEqual({ books: [] });

    const newTerm = await fixture.fetch("/api/books/search?q=distributed%20theory&mode=fts");
    expect(((await newTerm.json()) as { books: { id: number }[] }).books.map((b) => b.id)).toEqual([99]);

    // 5. DELETE -> removed from FTS5 search results
    await fixture.db.prepare("DELETE FROM books WHERE id = 99").run();
    const afterDelete = await fixture.fetch("/api/books/search?q=distributed%20theory&mode=fts");
    expect(((await afterDelete.json()) as { books: { id: number }[] }).books.map((b) => b.id)).not.toContain(99);
  });
});
