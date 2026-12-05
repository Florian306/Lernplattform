-- Run once in Cloudflare D1 Console (database: lernplattform) if desired.
-- Note: functions/api/cms.js also creates this table automatically on first write.
CREATE TABLE IF NOT EXISTS cms_state (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
