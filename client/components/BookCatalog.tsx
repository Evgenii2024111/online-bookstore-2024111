import type { Book } from "../types";
import { BookCard } from "./BookCard";

type Props = {
  books: Book[];
  onSelect: (id: number) => void;
};

export function BookCatalog({ books, onSelect }: Props) {
  if (books.length === 0) {
    return (
      <p role="status">
        No books found.
      </p>
    );
  }
  return (
    <section className="book-grid">
      {books.map(book => (
        <BookCard
          key={book.id}
          book={book}
          onSelect={onSelect}
        />
      ))}
    </section>
  );
}
