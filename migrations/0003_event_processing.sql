-- Session 3: Idempotent event inbox and daily sales rollup
CREATE TABLE IF NOT EXISTS processed_events (
  event_id INTEGER PRIMARY KEY REFERENCES order_events(id),
  processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales_daily (
  day TEXT NOT NULL,
  book_id INTEGER NOT NULL REFERENCES books(id),
  qty_sold INTEGER NOT NULL CHECK (qty_sold >= 0),
  PRIMARY KEY (day, book_id)
);
