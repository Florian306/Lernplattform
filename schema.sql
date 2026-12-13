-- Campus Relational Schema for Cloudflare D1 (SQLite)
-- Note: functions/api/cms.js also creates these tables automatically on first request.

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  section TEXT DEFAULT '',
  chapter_number TEXT DEFAULT '',
  title TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'published',
  locked INTEGER NOT NULL DEFAULT 0,
  use_levels INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_levels (
  lesson_id TEXT NOT NULL,
  level_key TEXT NOT NULL,
  label TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (lesson_id, level_key)
);

CREATE TABLE IF NOT EXISTS lesson_blocks (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL,
  level_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL,
  bg_color TEXT DEFAULT '',
  size TEXT DEFAULT '',
  align TEXT DEFAULT 'left',
  gate_next INTEGER NOT NULL DEFAULT 0,
  content_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lessons_subject ON lessons(subject_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_blocks_lesson_level ON lesson_blocks(lesson_id, level_key, sort_order);
