-- Session 3 Extension: University Textbook Course Mapping (EXT-01)
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_code TEXT NOT NULL UNIQUE,
  course_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  instructor TEXT NOT NULL DEFAULT '',
  term TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS course_books (
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  required INTEGER NOT NULL DEFAULT 1 CHECK (required IN (0, 1)),
  PRIMARY KEY (course_id, book_id)
);

-- Synthetic seed data referencing core catalog books (ids 1..6)
INSERT OR IGNORE INTO courses (id, course_code, course_name, department, instructor, term) VALUES
  (1, 'CS101', 'Introduction to Programming', 'Computer Science', 'Dr. A. Ada', 'Fall 2026'),
  (2, 'CS301', 'Database Systems', 'Computer Science', 'Prof. B. Lee', 'Fall 2026'),
  (3, 'IS210', 'Data Management & Cloud Architectures', 'Information Systems', 'Dr. C. Kim', 'Fall 2026'),
  (4, 'CS499', 'Senior Capstone Seminar (No Texts)', 'Computer Science', 'Prof. D. Patel', 'Fall 2026');

INSERT OR IGNORE INTO course_books (course_id, book_id, required) VALUES
  (1, 1, 1),
  (1, 3, 0),
  (2, 2, 1),
  (2, 5, 0),
  (3, 2, 1),
  (3, 4, 1),
  (3, 6, 0);
