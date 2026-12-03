# Feature Specification: 004 — University Textbook Store (Extension)

**Spec ID:** `SPEC-004`  
**Status:** Approved (Implemented in `core-b`)  
**Course Feature:** `EXT-01` (University Textbook Course Mapping)  
**Student ID:** `2024111`  

## 1. Feature Description

Enables university students and faculty to browse university courses and view the textbooks assigned to each course. A single book in the core `books` catalog can be assigned to multiple courses across departments, and each course-book link records whether the textbook is `required` (`1`) or recommended (`0`).

## 2. Why a New Data Entity Is Needed

The core bookstore schema groups books by general `categories`, which cannot model academic course syllabi where one textbook (e.g., *Database Design*) is required in multiple courses (`CS301`, `IS210`) with course-specific requirement status (`required` vs recommended). This requires a many-to-many (`M:N`) relationship resolved by `courses` and `course_books`.

## 3. Acceptance Criteria

- **AC-EXT-01**: `courses` and `course_books` tables exist in D1 with a composite primary key `(course_id, book_id)` and foreign keys referencing `courses(id)` and `books(id)`.
- **AC-EXT-02**: `GET /api/courses` returns all courses ordered by `course_code ASC`.
- **AC-EXT-03**: `GET /api/courses/:id/books` returns the course metadata and its associated books joined from `books` and `course_books`.
- **AC-EXT-04**: Querying an unknown course ID (`GET /api/courses/99999/books` or non-positive ID) returns `404 COURSE_NOT_FOUND` (or `400 INVALID_INPUT` for invalid non-numeric IDs).
- **AC-EXT-05**: A course with zero assigned books returns `200` with `books: []`, and attempting to insert a duplicate `(course_id, book_id)` pair into `course_books` fails with a SQLite `PRIMARY KEY` constraint error.
- **AC-EXT-06** *(Added via `CHG-003`)*: `GET /api/courses/:id/books` defaults to returning only required textbooks (`cb.required = 1`), and returns both required and recommended textbooks when `?all=true` is passed.
- **AC-UI-08**: `ExtensionPanel` renders a course `<select>`, a `Show all textbooks` checkbox (`?all=true`), and textbook cards showing title, author, price, stock, and `Required` / `Recommended` status, using `AbortController` cleanup.
