# Implementation Plan: 004 — University Textbook Store (Extension)

**Spec ID:** `SPEC-004`  
**Status:** Approved  

## Implementation Plan

1. **D1 Migration (`migrations/0004_courses.sql`)**
   - Create `courses(id INTEGER PRIMARY KEY AUTOINCREMENT, course_code TEXT NOT NULL UNIQUE, course_name TEXT NOT NULL, department TEXT NOT NULL DEFAULT '', instructor TEXT NOT NULL DEFAULT '', term TEXT NOT NULL DEFAULT '')`.
   - Create `course_books(course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE, required INTEGER NOT NULL DEFAULT 1 CHECK (required IN (0, 1)), PRIMARY KEY (course_id, book_id))`.
   - Seed 4 synthetic courses (`CS101`, `CS301`, `IS210`, `CS499` with 0 books for empty-list testing) and `course_books` links referencing existing `books.id` 1..6.
2. **Backend Route (`src/routes/courses.ts`)**
   - `listCourses(env)`: `SELECT id, course_code AS courseCode, course_name AS courseName, department, instructor, term FROM courses ORDER BY course_code ASC`
   - `getCourseBooks(request, env, courseIdParam)`: validates positive integer `courseId`, returns `404 COURSE_NOT_FOUND` if course row does not exist, queries `JOIN books b ON b.id = cb.book_id` with `AND cb.required = 1` unless `?all=true`.
   - Register `GET /api/courses` and `GET /api/courses/:id/books` in `src/index.ts`.
3. **Frontend (`client/components/ExtensionPanel.tsx`)**
   - `getCourses` and `getCourseBooks(courseId, signal?, showAll?)` in `client/api.ts`.
   - Course selector, `Show all textbooks` toggle, and book cards with requirement badge and stock status.
