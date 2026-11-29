import { useEffect, useState } from "react";
import { getBook } from "../api";
import type { Book } from "../types";

type Props = {
  id: number;
  onClose: () => void;
};

export function BookDetail({ id, onClose }: Props) {
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setBook(null);

    getBook(id, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setBook(data);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setError(error.message || "Detail request failed.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  return (
    <section className="book-detail">
      <button onClick={onClose}>
        Close details
      </button>
      {loading && (
        <p role="status">Loading details...</p>
      )}
      {error && (
        <p role="alert">{error}</p>
      )}
      {!loading && book && (
        <>
          <h2>{book.title}</h2>
          <p>Author: {book.author}</p>
          {book.description && <p>{book.description}</p>}
          <p className="price">
            Price: ${(book.priceCents / 100).toFixed(2)}
          </p>
          <p>Stock: {book.stock}</p>
        </>
      )}
    </section>
  );
}
