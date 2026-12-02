import { describe, expect, it } from "vitest";
import { buildFtsQuery } from "../../src/services/search";

describe("buildFtsQuery", () => {
  it("quotes tokens and joins them with AND", () => {
    expect(buildFtsQuery("database design")).toBe('"database" AND "design"');
  });

  it("ignores surrounding whitespace and FTS5 operators/punctuation", () => {
    expect(buildFtsQuery("  database* OR \"SQL\":;  ")).toBe(
      '"database" AND "OR" AND "SQL"'
    );
  });

  it("returns empty string for empty or punctuation-only input", () => {
    expect(buildFtsQuery("")).toBe("");
    expect(buildFtsQuery("   ")).toBe("");
    expect(buildFtsQuery("!!! --- ???")).toBe("");
  });
});
