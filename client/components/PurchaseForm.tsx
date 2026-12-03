import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Book, Purchase, Receipt } from '../types';
import { ApiError, purchase } from '../api';
import { OrderReceipt } from './OrderReceipt';

type Props = {
  book: Book;
  customerId: number;
  onPurchased: () => Promise<void>;
  onPendingChange: (pending: boolean) => void;
};

export function PurchaseForm({
  book,
  customerId,
  onPurchased,
  onPendingChange,
}: Props) {
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [receiptRequestKey, setReceiptRequestKey] = useState('');
  const [unresolved, setUnresolved] = useState(false);

  const pendingPurchase = useRef<Purchase | null>(null);
  const inFlight = useRef(false);

  function clearIntent() {
    pendingPurchase.current = null;
    setUnresolved(false);
    onPendingChange(false);
  }

  async function refreshInventory() {
    try {
      await onPurchased();
    } catch {
      setError((previous) =>
        `${previous} Inventory refresh failed. Please refresh.`.trim()
      );
    }
  }

  async function handlePurchase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;

    if (
      !pendingPurchase.current &&
      (!Number.isSafeInteger(qty) || qty <= 0)
    ) {
      setError('Enter a positive integer.');
      return;
    }

    // Generate requestKey once per purchase intent and reuse across retries
    if (!pendingPurchase.current) {
      pendingPurchase.current = {
        customerId,
        bookId: book.id,
        qty,
        requestKey: crypto.randomUUID(),
      };
      setReceipt(null);
      setReceiptRequestKey('');
      setUnresolved(true);
      onPendingChange(true);
    }

    const input = pendingPurchase.current;
    inFlight.current = true;
    setBusy(true);
    setError('');

    try {
      const result = await purchase(input);
      setReceipt(result);
      setReceiptRequestKey(input.requestKey);
      clearIntent();
      await refreshInventory();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_STOCK') {
        setError('Not enough books in stock.');
        clearIntent();
        await refreshInventory();
      } else if (err instanceof ApiError && err.code === 'IDEMPOTENCY_CONFLICT') {
        setError(
          'The request key belongs to a different purchase. Start a new purchase.'
        );
        clearIntent();
      } else if (
        err instanceof ApiError &&
        [
          'INVALID_INPUT',
          'WRITES_DISABLED',
          'BOOK_NOT_FOUND',
          'CUSTOMER_NOT_FOUND',
        ].includes(err.code)
      ) {
        setError(err.message);
        clearIntent();
      } else {
        // Server may already have committed: preserve requestKey for retry
        setError('Purchase result is uncertain. Retry the same request.');
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="purchase-form" aria-label="Purchase book">
      <h3>Purchase Book</h3>
      <p>{book.title}</p>
      <p>Stock: {book.stock}</p>
      <form onSubmit={handlePurchase}>
        <label htmlFor="quantity">Quantity</label>
        <input
          id="quantity"
          type="number"
          min={1}
          step={1}
          value={qty}
          disabled={busy || unresolved}
          onChange={(e) => setQty(Number(e.target.value))}
        />
        <p>
          Estimated Total: $
          {(Number.isFinite(qty) && qty > 0
            ? (book.priceCents * qty) / 100
            : 0
          ).toFixed(2)}
        </p>
        <button
          type="submit"
          disabled={
            busy ||
            (!unresolved &&
              (book.stock === 0 ||
                !Number.isSafeInteger(qty) ||
                qty <= 0 ||
                qty > book.stock))
          }
        >
          {busy
            ? 'Processing...'
            : unresolved
              ? 'Retry Same Purchase'
              : 'Buy Now'}
        </button>
        {busy && <p role="status">Processing purchase...</p>}
        {error && <p role="alert">{error}</p>}
      </form>
      {receipt && <OrderReceipt receipt={receipt} requestKey={receiptRequestKey} />}
    </section>
  );
}
