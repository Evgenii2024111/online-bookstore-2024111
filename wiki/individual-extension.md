# Individual Extension: University Textbook Course Mapping (`EXT-01`)

See also: [[design-decisions]], [[test-results-and-lessons]]

## Schema (`migrations/0004_courses.sql`)
- `courses(id PK, course_code UNIQUE, course_name, department, instructor, term)`
- `course_books(course_id FK -> courses(id), book_id FK -> books(id), required IN (0, 1), PRIMARY KEY (course_id, book_id))`

## API & Living Spec (`CHG-003`)
- `GET /api/courses`: Lists courses ordered by `course_code ASC`.
- `GET /api/courses/:id/books`: Defaults to required textbooks only (`cb.required = 1`, `AC-EXT-06` via `CHG-003`); `?all=true` returns both required and recommended textbooks. Unknown course IDs return `404 COURSE_NOT_FOUND`.
- **Instructor-seeded Fault Exercise**: Replacing `JOIN course_books` with `SELECT * FROM books WHERE category_id = 1` breaks `M:N` course assignment and loses `required` status.
