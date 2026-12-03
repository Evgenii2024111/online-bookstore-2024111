import type { Receipt } from '../types';
import { OrderEventStatus } from './OrderEventStatus';

type Props = {
  receipt: Receipt;
  requestKey?: string;
};

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function OrderReceipt({ receipt, requestKey }: Props) {
  return (
    <section className="order-receipt" aria-label="Order receipt">
      <h3>Purchase Successful</h3>
      <p>Order ID: {receipt.orderId}</p>
      <p>Book ID: {receipt.bookId}</p>
      <p>Quantity: {receipt.qty}</p>
      <p>Unit Price: {money(receipt.unitPriceCents)}</p>
      <p className="price">Total: {money(receipt.totalCents)}</p>
      {requestKey && <OrderEventStatus orderId={receipt.orderId} requestKey={requestKey} />}
    </section>
  );
}
