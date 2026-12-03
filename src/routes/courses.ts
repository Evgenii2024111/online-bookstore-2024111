import { apiError } from '../http';

type CourseRow = {
  id: number;
  courseCode: string;
  courseName: string;
  department: string;
  instructor: string;
  term: string;
};

type CourseBookRow = {
  id: number;
  title: string;
  author: string;
  description: string;
  priceCents: number;
  stock: number;
  categoryId: number;
  required: number;
};

export async function listCourses(db: D1Database): Promise<Response> {
  const { results } = await db
    .prepare(
      `
      SELECT
        id,
        course_code AS courseCode,
        course_name AS courseName,
        department,
        instructor,
        term
      FROM courses
      ORDER BY course_code ASC
    `
    )
    .all<CourseRow>();

  return Response.json({ courses: results }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}

export async function getCourseBooks(
  request: Request,
  db: D1Database,
  courseIdParam: string
): Promise<Response> {
  if (!/^[1-9]\d*$/.test(courseIdParam)) {
    return apiError(400, 'INVALID_INPUT', 'Course ID must be a positive integer.');
  }
  const courseId = Number(courseIdParam);

  const course = await db
    .prepare(
      `
      SELECT
        id,
        course_code AS courseCode,
        course_name AS courseName,
        department,
        instructor,
        term
      FROM courses
      WHERE id = ?
    `
    )
    .bind(courseId)
    .first<CourseRow>();

  if (!course) {
    return apiError(404, 'COURSE_NOT_FOUND', 'Course not found.');
  }

  const url = new URL(request.url);
  const showAll = url.searchParams.get('all') === 'true';
  const requiredFilter = showAll ? '' : 'AND cb.required = 1';

  const { results } = await db
    .prepare(
      `
      SELECT
        b.id,
        b.title,
        b.author,
        b.description,
        b.price_cents AS priceCents,
        b.stock,
        b.category_id AS categoryId,
        cb.required AS required
      FROM course_books cb
      JOIN books b ON b.id = cb.book_id
      WHERE cb.course_id = ?
      ${requiredFilter}
      ORDER BY cb.required DESC, b.id ASC
    `
    )
    .bind(courseId)
    .all<CourseBookRow>();

  return Response.json(
    {
      course,
      books: results.map((b) => ({
        ...b,
        required: b.required === 1,
      })),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
