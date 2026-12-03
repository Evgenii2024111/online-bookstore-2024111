import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { recommend } from '../api';
import type { RecommendationItem } from '../types';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function RecommendationPanel() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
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
      setError('Enter what kind of book you are looking for.');
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError('');
    setNote('');
    setSubmitted(true);

    try {
      const result = await recommend(trimmed, 3, controller.signal);
      if (!controller.signal.aborted) {
        setItems(result.recommendations ?? []);
        setNote(result.note ?? '');
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setItems([]);
        setError(err instanceof Error ? err.message : 'Recommendations unavailable.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  return (
    <section className="recommend-section" aria-label="AI Recommendations">
      <h2>AI Book Recommendations</h2>
      <form onSubmit={handleSubmit} className="search-form">
        <label htmlFor="recommend-query">Ask for a grounded catalog recommendation</label>
        <input
          id="recommend-query"
          type="text"
          value={query}
          placeholder="e.g. beginner friendly cloud and database books"
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Thinking...' : 'Get Recommendations'}
        </button>
      </form>

      {loading && <p role="status">Generating grounded recommendations...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && submitted && items.length === 0 && (
        <p role="status">{note || 'No grounded recommendations found.'}</p>
      )}
      {!loading && !error && items.length > 0 && (
        <ul className="book-grid">
          {items.map((item) => (
            <li key={item.bookId} className="book-card">
              <h3>{item.title}</h3>
              <p>Author: {item.author}</p>
              <p className="price">{money(item.priceCents)}</p>
              <p>{item.stock > 0 ? `${item.stock} in stock` : 'Sold out'}</p>
              <p className="reason">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
