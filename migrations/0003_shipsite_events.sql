-- First-party events. New rows only. Do not copy or retag a legacy site_events table.
-- Idempotent: an earlier apply recorded this under the colliding name 0002_shipsite_events.sql.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT
);

CREATE INDEX IF NOT EXISTS shipsite_events_occurred ON shipsite_events (occurred_at);
