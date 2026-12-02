-- Migration: 0002_fts.sql
-- Description: Transactional outbox (order_events), order_items uniqueness, customers view, and FTS5 backfill/triggers.
PRAGMA foreign_keys = ON;

-- 1. Transactional outbox for order events
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload TEXT,
  published_at TEXT,
  processed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_id, event_type)
);

CREATE INDEX IF NOT EXISTS idx_order_events_unpublished
  ON order_events(published_at, id);

-- 2. Enforce at most one line item per (order_id, book_id)
CREATE UNIQUE INDEX IF NOT EXISTS idx_order_items_order_book
  ON order_items(order_id, book_id);

-- 3. Compatibility view exposing synthetic customers alongside users
CREATE VIEW IF NOT EXISTS customers AS
  SELECT id, email, name, created_at FROM users;

-- 4. Ensure FTS5 virtual table and sync triggers exist and backfill existing rows
CREATE VIRTUAL TABLE IF NOT EXISTS books_fts USING fts5(
  title, author, description, content='books', content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS books_ai AFTER INSERT ON books BEGIN
  INSERT INTO books_fts(rowid, title, author, description)
  VALUES (new.id, new.title, new.author, new.description);
END;

CREATE TRIGGER IF NOT EXISTS books_ad AFTER DELETE ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, description)
  VALUES ('delete', old.id, old.title, old.author, old.description);
END;

CREATE TRIGGER IF NOT EXISTS books_au AFTER UPDATE OF title, author, description ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, description)
  VALUES ('delete', old.id, old.title, old.author, old.description);
  INSERT INTO books_fts(rowid, title, author, description)
  VALUES (new.id, new.title, new.author, new.description);
END;

INSERT INTO books_fts(books_fts) VALUES ('rebuild');
