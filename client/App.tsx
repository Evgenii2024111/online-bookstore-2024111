import { useEffect, useState } from "react";
import { getBooks, getHealth, searchBooks } from "./api";
import type { Book } from "./types";
import { StatusMessage } from "./components/StatusMessage";
import { BookCatalog } from "./components/BookCatalog";
import { KeywordSearch } from "./components/KeywordSearch";
import { BookDetail } from "./components/BookDetail";

export default function App() {
  const [health, setHealth] = useState<"loading" | "ok" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("Catalog");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Health check request
  useEffect(() => {
    const controller = new AbortController();
    setHealth("loading");
    getHealth(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setHealth("ok");
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth("error");
      });
    return () => controller.abort();
  }, [attempt]);

  // Initial catalog request
  useEffect(() => {
    const controller = new AbortController();
    getBooks(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setBooks(data?.books ?? []);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err?.message ?? "Failed to load books.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  // Search request
  async function handleSearch(query: string) {
    if (loading) return;
    setLoading(true);
    setError("");
    setSelectedId(null);
    setMode("Search Results");
    try {
      const result = await searchBooks(query);
      setBooks(result?.books ?? []);
    } catch (err) {
      setBooks([]);
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  // Return to full catalog
  async function handleCatalog() {
    if (loading) return;
    setLoading(true);
    setError("");
    setSelectedId(null);
    setMode("Catalog");
    try {
      const result = await getBooks();
      setBooks(result?.books ?? []);
    } catch (err) {
      setBooks([]);
      setError(err instanceof Error ? err.message : "Catalog request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <header>
        <p className="eyebrow">Database Theory &amp; Application · 2026</p>
        <h1>Online Bookstore</h1>
      </header>

      <section aria-labelledby="health" className="health-section">
        <h2 id="health" style={{ display: "none" }}>Environment check</h2>
        <StatusMessage error={health === "error"}>
          {health === "loading"
            ? "Checking Worker and D1…"
            : health === "ok"
            ? "Worker and D1 connected (SELECT 1)."
            : "Worker or D1 unavailable. Check the local terminal and retry."}
        </StatusMessage>
      </section>

      <section className="catalog-section">
        <KeywordSearch busy={loading} onSearch={handleSearch} />
        <button disabled={loading} onClick={handleCatalog}>
          Show all books
        </button>

        <h2>{mode}</h2>

        {loading && <p role="status">Loading books...</p>}
        {health !== "error" && error && <p role="alert">{error}</p>}
        {!loading && !error && (
          <>
            <p role="status">{books.length} books found</p>
            <BookCatalog books={books} onSelect={setSelectedId} />
          </>
        )}
        {selectedId !== null && (
          <BookDetail id={selectedId} onClose={() => setSelectedId(null)} />
        )}
      </section>
    </main>
  );
}
