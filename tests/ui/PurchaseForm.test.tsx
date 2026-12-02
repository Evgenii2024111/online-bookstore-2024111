import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PurchaseForm } from "../../client/components/PurchaseForm";
import type { Book } from "../../client/types";

const sampleBook: Book = {
  id: 1,
  title: "SQL for Beginners",
  author: "A. Smith",
  priceCents: 3000,
  stock: 5,
};

describe("PurchaseForm", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("updates estimated total when quantity changes", () => {
    render(
      <PurchaseForm
        book={sampleBook}
        customerId={1}
        onPurchased={vi.fn().mockResolvedValue(undefined)}
        onPendingChange={vi.fn()}
      />
    );
    expect(screen.getByText(/Estimated Total: \$30\.00/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Quantity"), {
      target: { value: "3" },
    });
    expect(screen.getByText(/Estimated Total: \$90\.00/)).toBeInTheDocument();
  });

  it("disables submit while processing and displays receipt + refreshes inventory on success", async () => {
    let resolveFetch!: (val: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((res) => {
          resolveFetch = res;
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const onPurchased = vi.fn().mockResolvedValue(undefined);
    const onPendingChange = vi.fn();

    render(
      <PurchaseForm
        book={sampleBook}
        customerId={1}
        onPurchased={onPurchased}
        onPendingChange={onPendingChange}
      />
    );

    const button = screen.getByRole("button", { name: "Buy Now" });
    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Processing purchase...");
    expect(onPendingChange).toHaveBeenCalledWith(true);

    resolveFetch(
      new Response(
        JSON.stringify({
          orderId: 42,
          bookId: 1,
          qty: 1,
          unitPriceCents: 3000,
          totalCents: 3000,
        }),
        { status: 201 }
      )
    );

    expect(
      await screen.findByRole("region", { name: "Order receipt" })
    ).toHaveTextContent("Order ID: 42");
    await waitFor(() => expect(onPurchased).toHaveBeenCalledTimes(1));
    expect(onPendingChange).toHaveBeenLastCalledWith(false);
  });

  it("handles INSUFFICIENT_STOCK (409) by displaying alert and refreshing stock", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "INSUFFICIENT_STOCK", message: "Only 0 copies available." },
          }),
          { status: 409 }
        )
      )
    );
    const onPurchased = vi.fn().mockResolvedValue(undefined);

    render(
      <PurchaseForm
        book={sampleBook}
        customerId={1}
        onPurchased={onPurchased}
        onPendingChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Buy Now" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not enough books in stock."
    );
    await waitFor(() => expect(onPurchased).toHaveBeenCalledTimes(1));
  });

  it("preserves exact requestKey on network failure and reuses it on retry", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            orderId: 77,
            bookId: 1,
            qty: 1,
            unitPriceCents: 3000,
            totalCents: 3000,
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PurchaseForm
        book={sampleBook}
        customerId={1}
        onPurchased={vi.fn().mockResolvedValue(undefined)}
        onPendingChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Buy Now" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Purchase result is uncertain. Retry the same request."
    );

    const retryButton = screen.getByRole("button", { name: "Retry Same Purchase" });
    fireEvent.click(retryButton);

    expect(
      await screen.findByRole("region", { name: "Order receipt" })
    ).toHaveTextContent("Order ID: 77");

    const firstBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(secondBody.requestKey).toBe(firstBody.requestKey);
    expect(secondBody).toEqual(firstBody);
  });

  it("distinguishes IDEMPOTENCY_CONFLICT and WRITES_DISABLED errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "IDEMPOTENCY_CONFLICT",
              message: "Request key belongs to another purchase.",
            },
          }),
          { status: 409 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "WRITES_DISABLED",
              message: "Purchases and other writes are disabled.",
            },
          }),
          { status: 403 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PurchaseForm
        book={sampleBook}
        customerId={1}
        onPurchased={vi.fn().mockResolvedValue(undefined)}
        onPendingChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Buy Now" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request key belongs to a different purchase. Start a new purchase."
    );

    fireEvent.click(screen.getByRole("button", { name: "Buy Now" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Purchases and other writes are disabled."
    );
  });
});
