import { useEffect, useState } from 'react';
import { getCourseBooks, getCourses } from '../api';
import type { Course, CourseBook } from '../types';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function ExtensionPanel() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [books, setBooks] = useState<CourseBook[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoadingCourses(true);
    setError('');
    getCourses(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        const list = res.courses ?? [];
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseId(list[0].id);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load courses.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCourses(false);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (selectedCourseId === null) {
      setBooks([]);
      return;
    }
    const controller = new AbortController();
    setLoadingBooks(true);
    setError('');
    getCourseBooks(selectedCourseId, controller.signal, showAll)
      .then((res) => {
        if (!controller.signal.aborted) {
          setBooks(res.books ?? []);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setBooks([]);
          setError(err instanceof Error ? err.message : 'Failed to load course books.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingBooks(false);
        }
      });
    return () => controller.abort();
  }, [selectedCourseId, showAll]);

  return (
    <section className="courses-section" aria-label="University textbook courses">
      <h2>University Course Textbooks</h2>

      {loadingCourses && <p role="status">Loading courses...</p>}
      {error && <p role="alert">{error}</p>}

      {!loadingCourses && courses.length > 0 && (
        <div className="course-controls">
          <label htmlFor="course-select">Select Course</label>
          <select
            id="course-select"
            value={selectedCourseId ?? ''}
            onChange={(e) => setSelectedCourseId(Number(e.target.value))}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.courseCode} — {c.courseName}
              </option>
            ))}
          </select>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Show all textbooks (include recommended)
          </label>
        </div>
      )}

      {loadingBooks && <p role="status">Loading course textbooks...</p>}

      {!loadingBooks && !error && selectedCourseId !== null && books.length === 0 && (
        <p role="status">No textbooks assigned to this course.</p>
      )}

      {!loadingBooks && !error && books.length > 0 && (
        <ul className="book-grid">
          {books.map((book) => (
            <li key={book.id} className="book-card">
              <h3>{book.title}</h3>
              <p>Author: {book.author}</p>
              <p className="price">{money(book.priceCents)}</p>
              <p>{book.required ? 'Required' : 'Recommended'}</p>
              <p>{book.stock > 0 ? `${book.stock} in stock` : 'Sold out'}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
