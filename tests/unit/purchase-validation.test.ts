import { describe, expect, it } from "vitest";
import { apiError, validatePurchaseInput } from "../../src/services/purchase";

describe("validatePurchaseInput", () => {
  it("accepts a valid positive integer purchase with trimmed requestKey", () => {
    expect(
      validatePurchaseInput({
        customerId: 1,
        bookId: 2,
        qty: 3,
        requestKey: "req-abc-123",
      })
    ).toEqual({
      customerId: 1,
      bookId: 2,
      qty: 3,
      requestKey: "req-abc-123",
    });
  });

  it("rejects non-positive or fractional quantities", () => {
    for (const qty of [0, -1, 1.5, NaN, "1"]) {
      expect(
        validatePurchaseInput({
          customerId: 1,
          bookId: 1,
          qty,
          requestKey: "req-1",
        })
      ).toBeNull();
    }
  });

  it("rejects empty, padded, or oversized requestKey", () => {
    for (const requestKey of ["", "  abc", "abc  ", "x".repeat(129), 123]) {
      expect(
        validatePurchaseInput({
          customerId: 1,
          bookId: 1,
          qty: 1,
          requestKey,
        })
      ).toBeNull();
    }
  });

  it("rejects non-object request bodies", () => {
    expect(validatePurchaseInput(null)).toBeNull();
    expect(validatePurchaseInput([])).toBeNull();
    expect(validatePurchaseInput("invalid")).toBeNull();
  });
});

describe("apiError envelope", () => {
  it("returns standard { error: { code, message } } JSON envelope", async () => {
    const res = apiError(409, "INSUFFICIENT_STOCK", "Only 0 copies available.");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: {
        code: "INSUFFICIENT_STOCK",
        message: "Only 0 copies available.",
      },
    });
  });
});
