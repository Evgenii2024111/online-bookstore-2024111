import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFreshLocalFixture, type LocalFixture } from '../fixtures/purchase-fixtures';

describe('Session 3 Extension: University Course Textbooks (/api/courses)', () => {
  let fx: LocalFixture;

  beforeEach(async () => {
    fx = await createFreshLocalFixture();
  });

  afterEach(async () => {
    await fx.dispose();
  });

  it('AC-EXT-02: GET /api/courses returns seeded courses', async () => {
    const res = await fx.fetch('/api/courses');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { courses: Array<{ id: number; courseCode: string }> };
    expect(body.courses.length).toBeGreaterThanOrEqual(4);
    expect(body.courses.map((c) => c.courseCode)).toContain('CS301');
  });

  it('AC-EXT-03 & AC-EXT-06 (CHG-003): defaults to required=1 only, ?all=true returns all', async () => {
    const reqOnlyRes = await fx.fetch('/api/courses/2/books');
    expect(reqOnlyRes.status).toBe(200);
    const reqOnly = (await reqOnlyRes.json()) as {
      books: Array<{ id: number; required: boolean }>;
    };
    expect(reqOnly.books.length).toBe(1);
    expect(reqOnly.books.every((b) => b.required)).toBe(true);

    const allRes = await fx.fetch('/api/courses/2/books?all=true');
    expect(allRes.status).toBe(200);
    const all = (await allRes.json()) as {
      books: Array<{ id: number; required: boolean }>;
    };
    expect(all.books.length).toBe(2);
    expect(all.books.some((b) => !b.required)).toBe(true);
  });

  it('AC-EXT-04 & AC-EXT-05: 404 on unknown course, [] on empty course, PK error on duplicate', async () => {
    const missing = await fx.fetch('/api/courses/99999/books');
    expect(missing.status).toBe(404);

    const empty = await fx.fetch('/api/courses/4/books');
    expect(empty.status).toBe(200);
    const emptyBody = (await empty.json()) as { books: unknown[] };
    expect(emptyBody.books).toEqual([]);

    await expect(
      fx.db
        .prepare('INSERT INTO course_books (course_id, book_id, required) VALUES (2, 2, 1)')
        .run()
    ).rejects.toThrow();
  });
});
