import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { KeywordSearch } from "../../client/components/KeywordSearch";

it("submits the entered keyword", () => {
  const onSearch = vi.fn();
  render(
    <KeywordSearch
      busy={false}
      onSearch={onSearch}
    />
  );
  const input = screen.getByLabelText(
    "Search by title or author"
  );
  fireEvent.change(input, {
    target: {
      value: "database"
    }
  });
  fireEvent.click(
    screen.getByRole("button", {
      name: "Search"
    })
  );
  expect(onSearch).toHaveBeenCalledWith("database");
});
