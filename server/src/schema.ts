import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const commands = sqliteTable("commands", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  reply: text("reply").notNull(),
  kind: text("kind").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["reminder", "note", "task"] }).notNull(),
  text: text("text").notNull(),
  dueAt: integer("due_at", { mode: "timestamp_ms" }),
  done: integer("done").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const devices = sqliteTable("devices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  platform: text("platform", { enum: ["mac", "iphone", "android", "web", "windows"] }).notNull(),
  status: text("status", { enum: ["ready", "setup", "offline"] }).notNull().default("setup"),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const plans = sqliteTable("plans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  goal: text("goal").notNull(),
  deviceId: integer("device_id"),
  steps: text("steps").notNull().default("[]"),
  status: text("status", { enum: ["active", "done"] }).notNull().default("active"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const routines = sqliteTable("routines", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  time: text("time").notNull().default("09:00"),
  actionText: text("action_text").notNull(),
  deviceId: integer("device_id"),
  enabled: integer("enabled").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const activity = sqliteTable("activity", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  kind: text("kind").notNull().default("agent"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  language: text("language").notNull().default("en-IN"),
  wakePhrase: text("wake_phrase").notNull().default("hey sky"),
  voiceName: text("voice_name").notNull().default(""),
  rate: real("rate").notNull().default(1),
  speakReplies: integer("speak_replies").notNull().default(1),
  accent: text("accent").notNull().default("cyan"),
});
