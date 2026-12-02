import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { KeywordSearch } from "../../client/components/KeywordSearch";

it("submits the entered keyword with default SQL search mode", () => {
  const onSearch = vi.fn();
  render(<KeywordSearch busy={false} onSearch={onSearch} />);

  const input = screen.getByLabelText("Search by title or author");
  fireEvent.change(input, { target: { value: "database" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));

  expect(onSearch).toHaveBeenCalledWith("database", "like");
});

it("allows switching to Full-Text Search mode", () => {
  const onSearch = vi.fn();
  render(<KeywordSearch busy={false} onSearch={onSearch} />);

  fireEvent.change(screen.getByLabelText("Search by title or author"), {
    target: { value: "relational database" },
  });
  fireEvent.change(screen.getByLabelText("Search mode"), {
    target: { value: "fts" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));

  expect(onSearch).toHaveBeenCalledWith("relational database", "fts");
});
