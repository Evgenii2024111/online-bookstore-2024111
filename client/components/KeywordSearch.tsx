import { useState } from "react";

type Props = {
  busy: boolean;
  onSearch: (query: string, mode: "like" | "fts") => void;
};

export function KeywordSearch({ busy, onSearch }: Props) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"like" | "fts">("like");

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (!busy && query.length > 0) {
          onSearch(query, mode);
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
      <label htmlFor="search-mode">
        Search mode
      </label>
      <select
        id="search-mode"
        value={mode}
        disabled={busy}
        onChange={event =>
          setMode(event.target.value === "fts" ? "fts" : "like")
        }
      >
        <option value="like">SQL Search</option>
        <option value="fts">Full-Text Search</option>
      </select>
      <button
        type="submit"
        disabled={busy || query.length === 0}
      >
        {busy ? "Please wait..." : "Search"}
      </button>
    </form>
  );
}
