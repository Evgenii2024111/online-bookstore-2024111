import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { semanticSearch } from '../api';
import type { RankedBook } from '../types';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function SemanticSearch() {
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<RankedBook[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter a search topic or question.');
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const result = await semanticSearch(trimmed, 5, controller.signal);
      if (!controller.signal.aborted) {
        setBooks(result.books ?? []);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setBooks([]);
        setError(err instanceof Error ? err.message : 'Semantic search failed.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  return (
    <section className="semantic-section" aria-label="Semantic search">
      <h2>Semantic Search</h2>
      <form onSubmit={handleSubmit} className="search-form">
        <label htmlFor="semantic-query">Describe what you want to learn</label>
        <input
          id="semantic-query"
          type="text"
          value={query}
          placeholder="e.g. ACID transactions and relational modeling"
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Semantic Search'}
        </button>
      </form>

      {loading && <p role="status">Running semantic search...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && searched && books.length === 0 && (
        <p role="status">No semantic matches found.</p>
      )}
      {!loading && !error && books.length > 0 && (
        <ul className="book-grid">
          {books.map((book) => (
            <li key={book.id} className="book-card">
              <h3>{book.title}</h3>
              <p>Author: {book.author}</p>
              <p className="price">{money(book.priceCents)}</p>
              <p>{book.stock > 0 ? `${book.stock} in stock` : 'Sold out'}</p>
              <p className="score">Similarity: {(book.score * 100).toFixed(0)}%</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
