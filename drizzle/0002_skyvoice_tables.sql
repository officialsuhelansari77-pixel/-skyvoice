DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE commands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  reply TEXT NOT NULL,
  kind TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  due_at INTEGER,
  done INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  language TEXT NOT NULL DEFAULT 'en-IN',
  wake_phrase TEXT NOT NULL DEFAULT 'hey sky',
  voice_name TEXT NOT NULL DEFAULT '',
  rate REAL NOT NULL DEFAULT 1,
  speak_replies INTEGER NOT NULL DEFAULT 1,
  accent TEXT NOT NULL DEFAULT 'cyan'
);
