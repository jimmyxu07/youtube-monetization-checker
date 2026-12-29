-- Watch channels and public-field changes. Sessions and contact messages
-- stay on the platform tables; this migration does not recreate them.

CREATE TABLE IF NOT EXISTS watch_channels (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  video_url TEXT NOT NULL,
  author_url TEXT NOT NULL,
  author_name TEXT NOT NULL,
  title TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  checked_at TEXT NOT NULL,
  emails_sent_month TEXT NOT NULL DEFAULT '',
  emails_sent_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS watch_channels_user_author
  ON watch_channels (user_id, author_url);

CREATE INDEX IF NOT EXISTS watch_channels_user ON watch_channels (user_id);

CREATE TABLE IF NOT EXISTS watch_changes (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL,
  field TEXT NOT NULL,
  old_value TEXT NOT NULL,
  new_value TEXT NOT NULL,
  at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS watch_changes_channel ON watch_changes (channel_id, at);
