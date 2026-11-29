import { useState } from "react";

type Props = {
  busy: boolean;
  onSearch: (query: string) => void;
};

export function KeywordSearch({ busy, onSearch }: Props) {
  const [query, setQuery] = useState("");

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (!busy && query.length > 0) {
          onSearch(query);
        }
      }}
    >
      <label htmlFor="keyword">
        Search by title or author
      </label>
      <input
        id="keyword"
        type="text"
        value={query}
        maxLength={100}
        disabled={busy}
        placeholder="Search books..."
        onChange={event => setQuery(event.target.value)}
      />
      <button
        type="submit"
        disabled={busy || query.length === 0}
      >
        {busy ? "Please wait..." : "Search"}
      </button>
    </form>
  );
}
