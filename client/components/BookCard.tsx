import type { Book } from "../types";

type Props = {
  book: Book;
  onSelect: (id: number) => void;
};

export function BookCard({ book, onSelect }: Props) {
  return (
    <article className="book-card">
      <h2>{book.title}</h2>
      <p>Author: {book.author}</p>
      <p className="price">
        ${(book.priceCents / 100).toFixed(2)}
      </p>
      {book.stock > 0 ? (
        <p>In stock: {book.stock}</p>
      ) : (
        <p className="sold-out">
          Sold out
        </p>
      )}
      <button onClick={() => onSelect(book.id)}>
        View details
      </button>
    </article>
  );
}
