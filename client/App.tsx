import { useCallback, useEffect, useState } from 'react';
import { getBooks, getHealth, searchBooks } from './api';
import type { Book } from './types';
import { StatusMessage } from './components/StatusMessage';
import { BookCatalog } from './components/BookCatalog';
import { KeywordSearch } from './components/KeywordSearch';
import { BookDetail } from './components/BookDetail';
import { PurchaseForm } from './components/PurchaseForm';
import { SemanticSearch } from './components/SemanticSearch';
import { RecommendationPanel } from './components/RecommendationPanel';
import { ExtensionPanel } from './components/ExtensionPanel';

type TabView = 'catalog' | 'semantic' | 'recommend' | 'courses';

export default function App() {
  const [health, setHealth] = useState<'loading' | 'ok' | 'error'>('loading');
  const [attempt] = useState(0);

  const [activeTab, setActiveTab] = useState<TabView>('catalog');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('Catalog');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pending, setPending] = useState(false);

  // Health check request
  useEffect(() => {
    const controller = new AbortController();
    setHealth('loading');
    getHealth(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setHealth('ok');
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth('error');
      });
    return () => controller.abort();
  }, [attempt]);

  const refreshBooks = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const result = await getBooks(signal);
      if (!signal?.aborted) {
        setBooks(result?.books ?? []);
        setError('');
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Could not load inventory.');
        throw err;
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // Initial catalog request
  useEffect(() => {
    const controller = new AbortController();
    void refreshBooks(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [refreshBooks]);

  // Search request (LIKE or FTS5)
  async function handleSearch(query: string, searchMode: 'like' | 'fts' = 'like') {
    if (loading || pending) return;
    setLoading(true);
    setError('');
    setSelectedId(null);
    setMode(searchMode === 'fts' ? 'Full-Text Search Results' : 'Search Results');
    try {
      const result = await searchBooks(query, undefined, searchMode);
      setBooks(result?.books ?? []);
    } catch (err) {
      setBooks([]);
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  }

  // Return to full catalog
  async function handleCatalog() {
    if (loading || pending) return;
    setSelectedId(null);
    setMode('Catalog');
    await refreshBooks().catch(() => {});
  }

  function handleSelectBook(id: number) {
    if (pending || loading) return;
    setSelectedId(id);
  }

  function switchTab(tab: TabView) {
    if (pending) return;
    setActiveTab(tab);
  }

  const selectedBook = books.find((b) => b.id === selectedId);

  return (
    <main className="container">
      <header>
        <p className="eyebrow">Database Theory &amp; Application · 2026</p>
        <h1>Online Bookstore</h1>
      </header>

      <section aria-labelledby="health" className="health-section">
        <h2 id="health" style={{ display: 'none' }}>
          Environment check
        </h2>
        <StatusMessage error={health === 'error'}>
          {health === 'loading'
            ? 'Checking Worker and D1…'
            : health === 'ok'
              ? 'Worker and D1 connected (SELECT 1).'
              : 'Worker or D1 unavailable. Check the local terminal and retry.'}
        </StatusMessage>
      </section>

      <nav className="app-tabs" aria-label="Bookstore sections">
        <button
          type="button"
          className={activeTab === 'catalog' ? 'active' : ''}
          disabled={pending}
          onClick={() => switchTab('catalog')}
        >
          Catalog
        </button>
        <button
          type="button"
          className={activeTab === 'semantic' ? 'active' : ''}
          disabled={pending}
          onClick={() => switchTab('semantic')}
        >
          Semantic Search
        </button>
        <button
          type="button"
          className={activeTab === 'recommend' ? 'active' : ''}
          disabled={pending}
          onClick={() => switchTab('recommend')}
        >
          AI Recommendation
        </button>
        <button
          type="button"
          className={activeTab === 'courses' ? 'active' : ''}
          disabled={pending}
          onClick={() => switchTab('courses')}
        >
          Courses
        </button>
      </nav>

      {activeTab === 'catalog' && (
        <section className="catalog-section">
          <KeywordSearch busy={loading || pending} onSearch={handleSearch} />
          <button disabled={loading || pending} onClick={handleCatalog}>
            Show all books
          </button>

          <h2>{mode}</h2>

          {loading && <p role="status">Loading books...</p>}
          {health !== 'error' && error && <p role="alert">{error}</p>}
          {!loading && !error && (
            <>
              <p role="status">{books.length} books found</p>
              <BookCatalog books={books} onSelect={handleSelectBook} />
            </>
          )}

          {selectedId !== null && (
            <BookDetail
              id={selectedId}
              onClose={() => {
                if (!pending) setSelectedId(null);
              }}
            />
          )}

          {selectedBook && (
            <PurchaseForm
              key={selectedBook.id}
              book={selectedBook}
              customerId={1}
              onPurchased={refreshBooks}
              onPendingChange={setPending}
            />
          )}
        </section>
      )}

      {activeTab === 'semantic' && <SemanticSearch />}
      {activeTab === 'recommend' && <RecommendationPanel />}
      {activeTab === 'courses' && <ExtensionPanel />}
    </main>
  );
}
