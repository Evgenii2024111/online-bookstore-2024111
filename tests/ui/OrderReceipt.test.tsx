import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderReceipt } from "../../client/components/OrderReceipt";

describe("OrderReceipt", () => {
  it("displays order details and formatted historical prices", () => {
    render(
      <OrderReceipt
        receipt={{
          orderId: 101,
          bookId: 1,
          qty: 2,
          unitPriceCents: 3000,
          totalCents: 6000,
        }}
      />
    );

    const section = screen.getByRole("region", { name: "Order receipt" });
    expect(section).toHaveTextContent("Purchase Successful");
    expect(section).toHaveTextContent("Order ID: 101");
    expect(section).toHaveTextContent("Book ID: 1");
    expect(section).toHaveTextContent("Quantity: 2");
    expect(section).toHaveTextContent("Unit Price: $30.00");
    expect(section).toHaveTextContent("Total: $60.00");
  });
});
