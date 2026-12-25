import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AppIcon, PlatformIcon, type AppIconName, type PlatformIconName } from "./app-icons";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Item = State["items"][number];
type Settings = State["settings"];
type Card = { label: string; href: string };
type Turn = { id: number; role: "user" | "sky"; text: string; card?: Card };

/* ---------------- icons (inline SVG) ---------------- */
function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const I = {
  mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v3",
  send: "M22 2 11 13 M22 2l-7 20-4-9-9-4 20-7z",
  play: "M6 4l14 8-14 8z",
  pause: "M7 4h4v16H7z M13 4h4v16h-4z",
  download: "M12 3v12 M6 11l6 6 6-6 M4 21h16",
  trash: "M3 6h18 M8 6V4h8v2 M6 6l1 15h10l1-15 M10 11v6 M14 11v6",
  check: "M4 12l5 5L20 6",
  plus: "M12 5v14 M5 12h14",
  phone: "M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z",
  bell: "M18 16v-5a6 6 0 1 0-12 0v5l-2 3h16z M10 21a2 2 0 0 0 4 0",
  note: "M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h4",
  task: "M9 6h11 M9 12h11 M9 18h11 M4 5l1 1 2-2 M4 11l1 1 2-2 M4 17l1 1 2-2",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  volume: "M4 10v4h4l5 4V6l-5 4H4z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11",
  camera: "M4 8h3l2-3h6l2 3h3v11H4z M12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.3-4.3",
  x: "M6 6l12 12 M18 6L6 18",
  refresh: "M20 12a8 8 0 1 1-2.3-5.6 M20 3v5h-5",
};

function PeakMark({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="peakg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#peakg)" />
      <path d="M12 46 L30 18 L40 34 L46 26 L54 46 Z" fill="#ffffff" />
      <path d="M25 46 L36 30 L44 46 Z" fill="#bae6fd" opacity="0.85" />
    </svg>
  );
}

function Waveform({ active, color = "#38bdf8" }: { active: boolean; color?: string }) {
  const heights = [10, 18, 26, 14, 22, 30, 16, 24, 12, 20];
  return (
    <span className="flex items-center gap-[3px]" aria-hidden="true">
      {heights.map((h, i) => (
        <span key={i} className={active ? "wave-bar" : ""}
          style={{
            width: 3, height: h, borderRadius: 2, background: color,
            animationDelay: `${i * 0.09}s`, opacity: active ? 1 : 0.45,
            transform: active ? undefined : "scaleY(0.4)",
          }} />
      ))}
    </span>
  );
}

/* ---------------- command parser ---------------- */
const APPS: Record<string, { label: string; url: string }> = {
  whatsapp: { label: "WhatsApp", url: "https://web.whatsapp.com" },
  youtube: { label: "YouTube", url: "https://www.youtube.com" },
  instagram: { label: "Instagram", url: "https://www.instagram.com" },
  google: { label: "Google", url: "https://www.google.com" },
  gmail: { label: "Gmail", url: "https://mail.google.com" },
  maps: { label: "Google Maps", url: "https://maps.google.com" },
  github: { label: "GitHub", url: "https://github.com" },
  chatgpt: { label: "ChatGPT", url: "https://chatgpt.com" },
  amazon: { label: "Amazon", url: "https://www.amazon.in" },
  flipkart: { label: "Flipkart", url: "https://www.flipkart.com" },
  spotify: { label: "Spotify", url: "https://open.spotify.com" },
  telegram: { label: "Telegram", url: "https://web.telegram.org" },
  facebook: { label: "Facebook", url: "https://www.facebook.com" },
  linkedin: { label: "LinkedIn", url: "https://www.linkedin.com" },
  netflix: { label: "Netflix", url: "https://www.netflix.com" },
  twitter: { label: "X (Twitter)", url: "https://x.com" },
  x: { label: "X (Twitter)", url: "https://x.com" },
  drive: { label: "Google Drive", url: "https://drive.google.com" },
  calendar: { label: "Google Calendar", url: "https://calendar.google.com" },
  photos: { label: "Google Photos", url: "https://photos.google.com" },
  jiosaavn: { label: "JioSaavn", url: "https://www.jiosaavn.com" },
  hotstar: { label: "Hotstar", url: "https://www.hotstar.com" },
  prime: { label: "Prime Video", url: "https://www.primevideo.com" },
  swiggy: { label: "Swiggy", url: "https://www.swiggy.com" },
  zomato: { label: "Zomato", url: "https://www.zomato.com" },
  paytm: { label: "Paytm", url: "https://paytm.com" },
  phonepe: { label: "PhonePe", url: "https://www.phonepe.com" },
  canva: { label: "Canva", url: "https://www.canva.com" },
  wikipedia: { label: "Wikipedia", url: "https://en.wikipedia.org" },
};

const HINDI_WORDS = ["kholo", "khol", "karo", "kar", "mera", "meri", "hai", "bhai", "batao", "dikhao",
  "chalao", "lagao", "banao", "bhejo", "sunao", "kaisa", "kya", "aaj", "kal", "baje", "yaad",
  "dilao", "dhundo", "rasta", "mausam", "khabar", "neeche", "upar", "chup", "bolo", "likho", "par", "ka", "ke", "mujhe"];

type Intent =
  | { type: "reply"; reply: string; kind: string; card?: Card }
  | { type: "open"; reply: string; kind: string; card: Card }
  | { type: "item"; reply: string; kind: string; itemKind: Item["kind"]; text: string; dueAt: string | null }
  | { type: "timer"; reply: string; kind: string; seconds: number }
  | { type: "camera"; reply: string; kind: string }
  | { type: "scroll"; reply: string; kind: string; dir: 1 | -1 }
  | { type: "pendingReviews"; reply: string; kind: string }
  | { type: "ask"; kind: string };

function parseDue(text: string): Date | null {
  const t = text.toLowerCase();
  const now = new Date();
  const inMatch = t.match(/(?:in|baad)\s*(\d+)\s*(minute|min|hour|ghante|ghanta)/) ??
    t.match(/(\d+)\s*(minute|min|hour|ghante|ghanta)\s*(?:baad|later)/);
  if (inMatch) {
    const n = Number(inMatch[1] ?? 0);
    const unit = inMatch[2] ?? "minute";
    const ms = unit.startsWith("hour") || unit.startsWith("ghant") ? n * 3600_000 : n * 60_000;
    return new Date(now.getTime() + ms);
  }
  const timeMatch = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)?/);
  const hasDay = /\b(kal|tomorrow|aaj|today)\b/.test(t);
  if (timeMatch && (hasDay || /baje|am|pm|:/.test(t))) {
    let hour = Number(timeMatch[1] ?? 9);
    const min = Number(timeMatch[2] ?? 0);
    const suffix = timeMatch[3] ?? "";
    if (suffix === "pm" && hour < 12) hour += 12;
    if (suffix === "am" && hour === 12) hour = 0;
    if (suffix === "baje" && hour <= 7) hour += 12; // "5 baje" usually evening
    const due = new Date(now);
    due.setHours(hour, min, 0, 0);
    if (/\b(kal|tomorrow)\b/.test(t)) due.setDate(due.getDate() + 1);
    else if (due.getTime() <= now.getTime()) due.setDate(due.getDate() + 1);
    return due;
  }
  if (/\b(kal|tomorrow)\b/.test(t)) {
    const due = new Date(now);
    due.setDate(due.getDate() + 1);
    due.setHours(9, 0, 0, 0);
    return due;
  }
  return null;
}

function cleanItemText(raw: string): string {
  return raw
    .replace(/\b(remind me to|remind me|reminder banao|reminder lagao|reminder set karo|reminder|yaad dilao|yaad dilana|note karo|note likho|note|task add karo|task banao|add task|todo|kaam add karo)\b/gi, " ")
    .replace(/\b(kal|tomorrow|aaj|today)\b/gi, " ")
    .replace(/\b\d{1,2}(:\d{2})?\s*(am|pm|baje)\b/gi, " ")
    .replace(/\bin\s+\d+\s*(minute|min|hour|ghante|ghanta)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(to|ki|ka|ke)\s+/i, "");
}

function evalMath(expr: string): number | null {
  const matched = expr.replace(/x/gi, "*").match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!matched || matched.join("") !== expr.replace(/x/gi, "*").replace(/\s/g, "")) return null;
  const tokens: string[] = matched;
  let pos = 0;
  const peek = () => tokens[pos];
  function parseExpr(): number {
    let v = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[pos++];
      const rhs = parseTerm();
      v = op === "+" ? v + rhs : v - rhs;
    }
    return v;
  }
  function parseTerm(): number {
    let v = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = tokens[pos++];
      const rhs = parseFactor();
      v = op === "*" ? v * rhs : v / rhs;
    }
    return v;
  }
  function parseFactor(): number {
    const tk = tokens[pos++];
    if (tk === "(") {
      const v = parseExpr();
      pos++; // closing paren
      return v;
    }
    if (tk === "-") return -parseFactor();
    return Number(tk ?? NaN);
  }
  const result = parseExpr();
  return Number.isFinite(result) ? Math.round(result * 1000) / 1000 : null;
}

const JOKES = [
  "Teacher: Homework kahan hai? Student: Sir, woh toh cloud par hai — bas download nahi ho raha!",
  "Why did the phone go to the doctor? Because it had a virus and too many notifications!",
  "Pappu: Mummy, aaj school mein sabne mujhe boss kaha. Mummy: Kyun? Pappu: Kyunki main class mein sabse late aaya, bilkul boss ki tarah!",
  "Why don't programmers like nature? It has too many bugs.",
];

function parseCommand(rawInput: string, items: Item[]): Intent {
  const raw = rawInput.trim();
  const t = raw.toLowerCase().replace(/[?!.,]+$/g, "").trim();
  const hi = HINDI_WORDS.some((w) => new RegExp(`\\b${w}\\b`).test(t));
  const say = (en: string, hinglish: string) => (hi ? hinglish : en);
  const searchCard = (q: string, label?: string): Card => ({
    label: label ?? `Search: ${q}`,
    href: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  });

  if (/^(hi|hello|hey|namaste|salam|assalam)/.test(t)) {
    return { type: "reply", kind: "greeting", reply: say(
      "Hello! I'm SkyVoice. Say 'WhatsApp kholo', 'Show me my next meeting', or ask me anything.",
      "Hello! Main SkyVoice hu. Bolo 'WhatsApp kholo', 'Meri next meeting dikhao', ya kuch bhi puchho.") };
  }
  if (/(who made you|who built you|tumhe kisne banaya|kisne banaya|your (creator|owner|maker)|tumhara malik)/.test(t)) {
    return { type: "reply", kind: "about", reply: say(
      "I was built by SUHEL ANSARI — a web developer who loves building by voice.",
      "Mujhe SUHEL ANSARI ne banaya hai — ek web developer, jo voice se cheezein banana pasand karta hai.") };
  }
  if (/(what can you do|help|kya kar sakte|kya kya kar)/.test(t)) {
    return { type: "reply", kind: "help", reply: say(
      "I can open apps and sites, search, call and message, set reminders, notes and tasks, run timers, pull up reviews, show your next meeting, and answer questions. Try: 'YouTube kholo' or 'Reminder banao kal 5 baje gym'.",
      "Main apps aur sites khol sakti hu, search, call, message, reminder, note, task, timer, reviews aur next meeting dikha sakti hu, aur sawalon ke jawab bhi deti hu. Try karo: 'YouTube kholo' ya 'Reminder banao kal 5 baje gym'.") };
  }
  if (/(what.*time|time kya|samay|kitne baje)/.test(t)) {
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return { type: "reply", kind: "time", reply: say(`It's ${time} right now.`, `Abhi ${time} baje hain.`) };
  }
  if (/(what.*date|date kya|aaj ki date|which day|kaunsa din)/.test(t)) {
    const date = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return { type: "reply", kind: "date", reply: say(`Today is ${date}.`, `Aaj ${date} hai.`) };
  }
  if (/(joke|chutkala|hasao)/.test(t)) {
    return { type: "reply", kind: "joke", reply: JOKES[Math.floor(Math.random() * JOKES.length)] ?? JOKES[0]! };
  }
  if (/(stop|chup|band karo|ruk jao)/.test(t) && t.length < 30) {
    return { type: "reply", kind: "stop", reply: say("Okay, stopping.", "Theek hai, ruk gayi.") };
  }

  // Timer
  const timerMatch = t.match(/(\d+)\s*(second|sec|minute|min|hour|ghante|ghanta)/);
  if (timerMatch && /(timer|alarm|lagao|set)/.test(t)) {
    const n = Number(timerMatch[1] ?? 1);
    const unit = timerMatch[2] ?? "minute";
    const seconds = unit.startsWith("sec") || unit === "second" ? n
      : unit.startsWith("hour") || unit.startsWith("ghant") ? n * 3600 : n * 60;
    return { type: "timer", kind: "timer", seconds, reply: say(
      `Timer set for ${n} ${unit}${n > 1 ? "s" : ""}. I'll tell you when it's done.`,
      `${n} ${unit} ka timer laga diya. Khatam hote hi bata dungi.`) };
  }

  // Next meeting
  if (/(next meeting|meri meeting|meeting dikhao|show.*meeting|upcoming)/.test(t)) {
    const upcoming = items
      .filter((i) => !i.done && i.dueAt && new Date(i.dueAt).getTime() > Date.now())
      .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime());
    const next = upcoming[0];
    if (next) {
      const when = new Date(next.dueAt!).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
      return { type: "reply", kind: "meeting", reply: say(
        `Your next one is "${next.text}" — ${when}.`,
        `Aapki next meeting hai "${next.text}" — ${when}.`) };
    }
    return { type: "reply", kind: "meeting", reply: say(
      "No upcoming meeting or reminder saved yet. Say 'Reminder banao kal 4 baje team meeting' and I'll keep it here.",
      "Abhi koi upcoming meeting ya reminder save nahi hai. Bolo 'Reminder banao kal 4 baje team meeting', main yahan rakh dungi.") };
  }

  // Reviews
  if (/reviews?/.test(t)) {
    const ofMatch = t.match(/reviews?\s+(?:of|for)\s+(.+)/) ?? t.match(/(.+?)\s+(?:ke|ka)\s+reviews?/);
    const product = ofMatch?.[1]?.replace(/\b(pull up|show|dikhao|can you|please)\b/g, "").trim();
    if (product && product.length > 2) {
      return { type: "open", kind: "reviews", card: searchCard(`${product} reviews`, `Reviews: ${product}`),
        reply: say(`Pulling up reviews for ${product}.`, `${product} ke reviews nikal rahi hu.`) };
    }
    return { type: "pendingReviews", kind: "reviews", reply: say(
      "Sure — which product? Say its name, like 'iPhone 16'.",
      "Bilkul — kis product ke? Naam bolo, jaise 'iPhone 16'.") };
  }

  // Reminder / note / task
  const isReminder = /(remind|reminder|yaad dila)/.test(t);
  const isNote = /\bnote\b/.test(t);
  const isTask = /(task|todo|kaam add)/.test(t);
  if (isReminder || isNote || isTask) {
    const kind: Item["kind"] = isReminder ? "reminder" : isNote ? "note" : "task";
    const text = cleanItemText(raw) || (kind === "reminder" ? "Reminder" : kind === "note" ? "Note" : "Task");
    const due = kind === "note" ? null : parseDue(t);
    const when = due ? due.toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null;
    return { type: "item", kind, itemKind: kind, text, dueAt: due ? due.toISOString() : null,
      reply: say(
        `${kind === "reminder" ? "Reminder" : kind === "note" ? "Note" : "Task"} saved: "${text}"${when ? ` — ${when}` : ""}.`,
        `${kind === "reminder" ? "Reminder" : kind === "note" ? "Note" : "Task"} save ho gaya: "${text}"${when ? ` — ${when}` : ""}.`) };
  }

  // Call
  const digits = t.replace(/[^\d+]/g, "");
  if (/^(call|phone|dial|call karo|phone karo)/.test(t) || /\b(call|phone)\b.*\d{5,}/.test(t)) {
    if (digits.replace(/\D/g, "").length >= 7) {
      return { type: "open", kind: "call", card: { label: `Call ${digits}`, href: `tel:${digits}` },
        reply: say(`Ready to call ${digits}. Tap the button to dial.`, `${digits} par call karne ke liye button dabao.`) };
    }
    const name = t.replace(/\b(call|phone|karo|ko|dial)\b/g, "").trim();
    return { type: "reply", kind: "call", reply: say(
      `I need a number to call ${name || "them"}. Say 'Call' followed by the number, like 'Call 98765 43210'.`,
      `${name || "Unhe"} call karne ke liye number chahiye. Bolo 'Call' ke baad number, jaise 'Call 98765 43210'.`) };
  }

  // Message
  if (/(message|msg|whatsapp par|whatsapp pe)/.test(t) && /(bhejo|send|likho|bolo|kaho|message)/.test(t)) {
    const num = digits.replace(/\D/g, "");
    const bodyMatch = raw.match(/(?:bolo|kaho|likho|message|msg)\s*[:\-]?\s*(.+)/i);
    const body = bodyMatch?.[1]?.replace(/\d[\d\s-]{6,}\d/g, "").trim() ?? "";
    const href = num.length >= 10
      ? `https://wa.me/${num.length === 10 ? "91" + num : num}?text=${encodeURIComponent(body)}`
      : `https://wa.me/?text=${encodeURIComponent(body)}`;
    return { type: "open", kind: "message", card: { label: "Open WhatsApp message", href },
      reply: say("Your WhatsApp message is ready — tap to open and send.",
        "WhatsApp message ready hai — kholne aur bhejne ke liye button dabao.") };
  }

  // Camera / scroll
  if (/(camera kholo|open camera|photo kheecho|photo lo)/.test(t)) {
    return { type: "camera", kind: "camera", reply: say("Opening your camera.", "Camera khol rahi hu.") };
  }
  if (/(scroll down|neeche scroll|neeche karo)/.test(t)) {
    return { type: "scroll", kind: "scroll", dir: 1, reply: say("Scrolling down.", "Neeche scroll kar rahi hu.") };
  }
  if (/(scroll up|upar scroll|upar karo)/.test(t)) {
    return { type: "scroll", kind: "scroll", dir: -1, reply: say("Scrolling up.", "Upar scroll kar rahi hu.") };
  }

  // Weather / news
  if (/(weather|mausam)/.test(t)) {
    return { type: "open", kind: "weather", card: searchCard("weather today", "Today's weather"),
      reply: say("Here's today's weather.", "Ye raha aaj ka mausam.") };
  }
  if (/(news|khabar|headlines)/.test(t)) {
    return { type: "open", kind: "news", card: { label: "Open Google News", href: "https://news.google.com" },
      reply: say("Opening the latest headlines.", "Latest khabrein khol rahi hu.") };
  }

  // Directions
  const dirMatch = t.match(/(?:directions? to|rasta|route to|maps? (?:par|pe|on))\s+(.+)/) ?? t.match(/(.+?)\s+(?:ka rasta|jaana hai|jana hai)/);
  if (dirMatch?.[1] && /(rasta|direction|route|maps|jaana|jana)/.test(t)) {
    const place = dirMatch[1].replace(/\b(dikhao|batao|please)\b/g, "").trim();
    return { type: "open", kind: "maps",
      card: { label: `Directions: ${place}`, href: `https://www.google.com/maps/search/${encodeURIComponent(place)}` },
      reply: say(`Showing ${place} on Maps.`, `${place} Maps par dikha rahi hu.`) };
  }

  // Play on YouTube
  const playMatch = t.match(/(?:play|chalao|sunao)\s+(.+)/) ?? t.match(/(.+?)\s+(?:chalao|play karo)/);
  if (playMatch?.[1] && /(play|chalao|sunao|song|music|video|gana)/.test(t)) {
    const q = playMatch[1].replace(/\b(on youtube|youtube par|youtube pe|song|music|video|gana|please)\b/g, "").trim();
    if (q.length > 1) {
      return { type: "open", kind: "play",
        card: { label: `Play on YouTube: ${q}`, href: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
        reply: say(`Playing ${q} on YouTube.`, `YouTube par ${q} chala rahi hu.`) };
    }
  }

  // Open app/site
  const openMatch = t.match(/(?:open|kholo|khol do|launch|start)\s+(.+)/) ?? t.match(/(.+?)\s+(?:kholo|khol do|open karo)/);
  if (openMatch?.[1]) {
    const target = openMatch[1].replace(/\b(please|app|website|site)\b/g, "").trim();
    const appKey = Object.keys(APPS).find((k) => target === k || target.startsWith(k + " ") || target.includes(k));
    if (appKey && APPS[appKey]) {
      const app = APPS[appKey];
      return { type: "open", kind: "open", card: { label: `Open ${app.label}`, href: app.url },
        reply: say(`Opening ${app.label}.`, `${app.label} khol rahi hu.`) };
    }
    if (/^[a-z0-9-]+\.[a-z]{2,}(\/\S*)?$/.test(target)) {
      return { type: "open", kind: "open", card: { label: `Open ${target}`, href: `https://${target}` },
        reply: say(`Opening ${target}.`, `${target} khol rahi hu.`) };
    }
    return { type: "open", kind: "search", card: searchCard(target),
      reply: say(`Searching for ${target}.`, `${target} search kar rahi hu.`) };
  }
  // Bare app name, e.g. "WhatsApp"
  if (APPS[t]) {
    const app = APPS[t];
    return { type: "open", kind: "open", card: { label: `Open ${app.label}`, href: app.url },
      reply: say(`Opening ${app.label}.`, `${app.label} khol rahi hu.`) };
  }

  // Search
  const searchMatch = t.match(/(?:search|google|dhundo|khojo)\s+(?:for\s+)?(.+)/) ?? t.match(/(.+?)\s+(?:search karo|google karo|dhundo)/);
  if (searchMatch?.[1]) {
    const q = searchMatch[1].replace(/\b(please|karo)\b/g, "").trim();
    return { type: "open", kind: "search", card: searchCard(q),
      reply: say(`Searching for ${q}.`, `${q} search kar rahi hu.`) };
  }

  // Math
  const mathMatch = t.replace(/\b(calculate|kitna hota hai|kitna hoga|what is|equals?)\b/g, "").trim();
  if (/^[\d\s+\-*/x().]+$/.test(mathMatch) && /\d/.test(mathMatch) && /[+\-*/x]/.test(mathMatch)) {
    const value = evalMath(mathMatch);
    if (value !== null) {
      return { type: "reply", kind: "math", reply: `${mathMatch.replace(/\s/g, "")} = ${value}` };
    }
  }

  return { type: "ask", kind: "ask" };
}

/* ---------------- ZIP (stored, no compression) ---------------- */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = (CRC_TABLE[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files: { name: string; content: string }[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const data = enc.encode(file.content);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: "application/zip" });
}
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------------- scenery ---------------- */
function Mountains({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 340" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 340 L0 210 L150 120 L260 190 L420 80 L560 180 L700 95 L850 200 L990 110 L1140 205 L1290 130 L1440 215 L1440 340 Z" fill="#12306e" opacity="0.65" />
      <path d="M0 340 L0 265 L180 175 L330 255 L500 150 L660 250 L820 160 L980 260 L1150 180 L1300 255 L1440 195 L1440 340 Z" fill="#0a2150" opacity="0.9" />
      <path d="M0 340 L0 305 L220 235 L430 300 L640 225 L860 305 L1080 240 L1280 300 L1440 260 L1440 340 Z" fill="#050d22" />
      <path d="M420 80 L452 108 L420 118 L390 106 Z" fill="#dbeafe" opacity="0.9" />
      <path d="M700 95 L728 120 L700 129 L674 118 Z" fill="#dbeafe" opacity="0.8" />
      <path d="M990 110 L1016 134 L990 142 L966 132 Z" fill="#dbeafe" opacity="0.8" />
    </svg>
  );
}

const STARS = Array.from({ length: 70 }, (_, i) => ({
  left: (i * 37.7) % 100,
  top: (i * 23.3) % 55,
  size: (i % 3) + 1,
  delay: (i % 7) * 0.45,
}));

/* ---------------- live demo ---------------- */
type Scenario = {
  id: string;
  tab: string;
  command: string;
  url: string;
  working: string;
  result: string;
};
const SCENARIOS: Scenario[] = [
  {
    id: "meeting", tab: "Next meeting", command: "Show me my next meeting",
    url: "calendar.skyvoice.app", working: "Checking your calendar…",
    result: "Design review — today at 4:00 PM. You have 2 hours to prepare.",
  },
  {
    id: "reviews", tab: "Pull up reviews", command: "Can you pull up the reviews?",
    url: "shop.example/camera", working: "Reading the product page…",
    result: "Found the only review — it's for the white version, not the pink one.",
  },
  {
    id: "whatsapp", tab: "WhatsApp kholo", command: "WhatsApp kholo",
    url: "phone home screen", working: "Opening WhatsApp…",
    result: "WhatsApp is open. Who should I message?",
  },
];

function DemoMock({ scenario, phase }: { scenario: Scenario; phase: number }) {
  if (scenario.id === "meeting") {
    return (
      <div className="p-4">
        <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--dim)]">
          <AppIcon name="calendar" size={26} /> TODAY · CALENDAR
        </p>
        <div className="mt-3 space-y-2">
          {[
            ["9:00 AM", "Team standup", false],
            ["11:30 AM", "Client call", false],
            ["4:00 PM", "Design review", true],
            ["6:30 PM", "Gym", false],
          ].map(([time, title, hot]) => (
            <div key={title as string}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-500 ${
                hot && phase >= 2
                  ? "bg-[var(--accent)] text-[var(--on-accent)] scale-[1.02] shadow-lg"
                  : "bg-white/5 text-[var(--text)]"
              }`}>
              <span className={`text-xs font-bold ${hot && phase >= 2 ? "" : "text-[var(--dim)]"}`}>{time}</span>
              <span className="text-sm font-semibold">{title}</span>
              {hot && phase >= 2 ? <span className="ml-auto text-xs font-bold">NEXT</span> : null}
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (scenario.id === "reviews") {
    return (
      <div className="relative p-4">
        <div className="flex gap-4">
          <div className="relative h-28 w-28 shrink-0 rounded-2xl bg-gradient-to-br from-pink-200 to-pink-400 shadow-inner" aria-hidden="true">
            <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-100 ring-4 ring-pink-300" />
            <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-800" />
            <div className="absolute right-2 top-2 h-3 w-3 rounded-full bg-white/90" />
            <div className="absolute bottom-2 left-2 h-2 w-8 rounded bg-white/70" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-snug">Retro Instant Camera (Candy Pink)</p>
            <p className="mt-1 text-xs text-amber-300">★★★★★ <span className="text-[var(--dim)]">5.0 (1 review)</span></p>
            <p className="mt-2 inline-block rounded-md bg-amber-400 px-2 py-0.5 text-sm font-extrabold text-slate-900">$134</p>
            <p className="mt-2 text-xs text-[var(--dim)]">Free delivery · In stock</p>
          </div>
        </div>
        <div className={`mt-4 rounded-xl border border-[var(--border)] bg-[#071633] p-3 transition-all duration-500 ${
          phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
          <p className="text-xs font-bold text-[var(--accent)]">THE ONLY REVIEW</p>
          <p className="mt-1 text-sm">“Great little camera, prints are lovely.”</p>
          <p className="mt-1 text-xs text-amber-300">Note: this review is for the <b>white</b> version.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="relative bg-gradient-to-b from-[#123a7a] via-[#0a2450] to-[#050d22] p-4 pb-10">
      <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-semibold text-white/85">
        <span>4:00 PM</span>
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <span className="flex items-end gap-[2px]">
            {[4, 6, 8, 10].map((h) => (
              <span key={h} className="w-[3px] rounded-sm bg-white/90" style={{ height: h }} />
            ))}
          </span>
          <span className="ml-1 inline-block h-3 w-6 rounded-[4px] border border-white/70 p-[2px]">
            <span className="block h-full w-3/4 rounded-[2px] bg-emerald-400" />
          </span>
        </span>
      </div>
      <div className="grid grid-cols-4 gap-x-2 gap-y-4">
        {([
          ["whatsapp", "WhatsApp"], ["youtube", "YouTube"], ["instagram", "Instagram"], ["gmail", "Gmail"],
          ["maps", "Maps"], ["spotify", "Spotify"], ["camera", "Camera"], ["photos", "Photos"],
          ["chrome", "Chrome"], ["settings", "Settings"], ["telegram", "Telegram"], ["calendar", "Calendar"],
        ] as [AppIconName, string][]).map(([icon, name]) => (
          <div key={name} className="flex flex-col items-center gap-1">
            <div className={`rounded-[13px] transition-all duration-500 ${
              name === "WhatsApp" && phase >= 1 ? "scale-110 ring-4 ring-emerald-300/70" : ""}`}>
              <AppIcon name={icon} size={52} />
            </div>
            <span className="text-[10px] font-medium text-white/90" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>{name}</span>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-4 flex max-w-[300px] items-center justify-around rounded-[26px] bg-white/15 px-3 py-2.5 backdrop-blur">
        {([
          ["phone", "Phone"], ["messages", "Messages"], ["chrome", "Chrome"], ["camera", "Camera"],
        ] as [AppIconName, string][]).map(([icon, name]) => (
          <AppIcon key={name} name={icon} size={50} />
        ))}
      </div>
      <div className={`relative mx-auto mt-4 max-w-[420px] rounded-2xl bg-[#0b141a] p-3 shadow-2xl ring-1 ring-white/10 transition-all duration-500 ${
        phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
        <p className="flex items-center gap-2 text-xs font-bold text-emerald-300">
          <AppIcon name="whatsapp" size={20} /> WhatsApp
        </p>
        <div className="mt-2 max-w-[80%] rounded-xl rounded-tl-sm bg-[#1f2c34] px-3 py-2 text-sm">Bhai, kal milte hain?</div>
        <div className="ml-auto mt-2 max-w-[80%] rounded-xl rounded-tr-sm bg-[#005c4b] px-3 py-2 text-sm">Haa, 5 baje pakka ✓✓</div>
      </div>
    </div>
  );
}

function LiveDemo() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState(0); // 0 listening/typing, 1 working, 2 result
  const [typed, setTyped] = useState(0);
  const [playing, setPlaying] = useState(true);
  const scenario = SCENARIOS[index] ?? SCENARIOS[0]!;

  useEffect(() => {
    if (!playing) return;
    setPhase(0);
    setTyped(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const typeTimer = setInterval(() => {
      setTyped((n) => {
        if (n >= scenario.command.length) {
          clearInterval(typeTimer);
          return n;
        }
        return n + 1;
      });
    }, 55);
    timers.push(setTimeout(() => setPhase(1), scenario.command.length * 55 + 500));
    timers.push(setTimeout(() => setPhase(2), scenario.command.length * 55 + 1900));
    timers.push(setTimeout(() => setIndex((i) => (i + 1) % SCENARIOS.length), scenario.command.length * 55 + 5600));
    return () => {
      clearInterval(typeTimer);
      timers.forEach(clearTimeout);
    };
  }, [index, playing, scenario.command]);

  const status = phase === 0 ? "Listening…" : phase === 1 ? scenario.working : scenario.result;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {SCENARIOS.map((s, i) => (
          <button key={s.id} type="button" aria-label={`Demo: ${s.tab}`}
            onClick={() => { setIndex(i); setPlaying(true); }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              i === index ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-white/5 text-[var(--dim)] hover:bg-white/10"}`}>
            {s.tab}
          </button>
        ))}
        <button type="button" aria-label={playing ? "Pause demo" : "Play demo"}
          onClick={() => setPlaying((p) => !p)}
          className="ml-auto flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-white/10">
          <Icon d={playing ? I.pause : I.play} size={16} /> {playing ? "Pause" : "Play"}
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[#0a1a3d] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--border)] bg-[#071633] px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-red-400" />
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="h-3 w-3 rounded-full bg-emerald-400" />
          <span className="ml-2 truncate rounded-md bg-white/5 px-3 py-1 text-xs text-[var(--dim)]">{scenario.url}</span>
          <span className="ml-auto shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-red-300">● LIVE DEMO</span>
        </div>
        <div className="relative">
          <DemoMock scenario={scenario} phase={phase} />
          <div className="pointer-events-none relative z-10 -mt-7 flex justify-center px-4 pb-5">
            <div className="float-pill flex max-w-full items-center gap-3 rounded-full bg-[#04122e]/95 py-2.5 pl-3 pr-5 shadow-2xl ring-1 ring-white/15 backdrop-blur">
              <PeakMark size={30} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {scenario.command.slice(0, typed)}
                  {phase === 0 ? <span className="animate-pulse">▍</span> : null}
                </p>
                <p className={`truncate text-xs ${phase === 2 ? "text-emerald-300" : "text-sky-300"}`}>{status}</p>
              </div>
              <Waveform active={phase < 2} />
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-[var(--dim)]">
        This is SkyVoice being used — speak, and it acts on the page in front of you.
      </p>
    </div>
  );
}

/* ---------------- speech recognition types ---------------- */
type SRResultItem = { isFinal: boolean; 0: { transcript: string } };
type SREvent = { resultIndex: number; results: { length: number; [i: number]: SRResultItem } };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
function getRecognitionCtor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as
    | (new () => Recognition)
    | undefined;
  return ctor ?? null;
}

const ACCENTS: Record<string, string> = {
  cyan: "#38bdf8", violet: "#a78bfa", amber: "#fbbf24", green: "#34d399", pink: "#f472b6",
};
/* All listening / reply languages. Codes are BCP-47 tags used directly for
   speech recognition (rec.lang) and text-to-speech (utter.lang + voice match).
   "auto" uses the device language for listening and replies in whatever
   language the user speaks/types; "hinglish" listens with en-IN (which hears
   Roman Hindi best) and replies in Roman Hindi + English. Actual mic/voice
   availability for a language depends on the browser/device. */
type LangOption = { code: string; label: string; native: string; group: string };
const LANGUAGES: LangOption[] = [
  { code: "auto", label: "Auto detect", native: "Jo bologe, wahi language", group: "Smart" },
  { code: "hinglish", label: "Hinglish", native: "Hindi + English (Roman)", group: "Smart" },
  { code: "en-IN", label: "English (India)", native: "English", group: "Popular" },
  { code: "hi-IN", label: "Hindi", native: "हिन्दी", group: "Popular" },
  { code: "ur-PK", label: "Urdu (Pakistan)", native: "اردو", group: "Popular" },
  { code: "ur-IN", label: "Urdu (India)", native: "اردو", group: "Popular" },
  { code: "bn-IN", label: "Bengali (India)", native: "বাংলা", group: "Indian languages" },
  { code: "bn-BD", label: "Bengali (Bangladesh)", native: "বাংলা", group: "Indian languages" },
  { code: "ta-IN", label: "Tamil", native: "தமிழ்", group: "Indian languages" },
  { code: "te-IN", label: "Telugu", native: "తెలుగు", group: "Indian languages" },
  { code: "mr-IN", label: "Marathi", native: "मराठी", group: "Indian languages" },
  { code: "gu-IN", label: "Gujarati", native: "ગુજરાતી", group: "Indian languages" },
  { code: "pa-IN", label: "Punjabi", native: "ਪੰਜਾਬੀ", group: "Indian languages" },
  { code: "kn-IN", label: "Kannada", native: "ಕನ್ನಡ", group: "Indian languages" },
  { code: "ml-IN", label: "Malayalam", native: "മലയാളം", group: "Indian languages" },
  { code: "or-IN", label: "Odia", native: "ଓଡ଼ିଆ", group: "Indian languages" },
  { code: "as-IN", label: "Assamese", native: "অসমীয়া", group: "Indian languages" },
  { code: "ne-NP", label: "Nepali", native: "नेपाली", group: "Indian languages" },
  { code: "si-LK", label: "Sinhala", native: "සිංහල", group: "Indian languages" },
  { code: "kok-IN", label: "Konkani", native: "कोंकणी", group: "Indian languages" },
  { code: "mai-IN", label: "Maithili", native: "मैथिली", group: "Indian languages" },
  { code: "sa-IN", label: "Sanskrit", native: "संस्कृतम्", group: "Indian languages" },
  { code: "sd-PK", label: "Sindhi", native: "سنڌي", group: "Indian languages" },
  { code: "ps-AF", label: "Pashto", native: "پښتو", group: "World languages" },
  { code: "fa-IR", label: "Persian (Farsi)", native: "فارسی", group: "World languages" },
  { code: "ar-SA", label: "Arabic (Saudi Arabia)", native: "العربية", group: "World languages" },
  { code: "ar-EG", label: "Arabic (Egypt)", native: "العربية", group: "World languages" },
  { code: "en-US", label: "English (US)", native: "English", group: "World languages" },
  { code: "en-GB", label: "English (UK)", native: "English", group: "World languages" },
  { code: "en-AU", label: "English (Australia)", native: "English", group: "World languages" },
  { code: "en-CA", label: "English (Canada)", native: "English", group: "World languages" },
  { code: "es-ES", label: "Spanish (Spain)", native: "Español", group: "World languages" },
  { code: "es-MX", label: "Spanish (Mexico)", native: "Español", group: "World languages" },
  { code: "fr-FR", label: "French", native: "Français", group: "World languages" },
  { code: "de-DE", label: "German", native: "Deutsch", group: "World languages" },
  { code: "pt-PT", label: "Portuguese (Portugal)", native: "Português", group: "World languages" },
  { code: "pt-BR", label: "Portuguese (Brazil)", native: "Português", group: "World languages" },
  { code: "ru-RU", label: "Russian", native: "Русский", group: "World languages" },
  { code: "zh-CN", label: "Chinese (Mandarin, Simplified)", native: "中文（简体）", group: "World languages" },
  { code: "zh-TW", label: "Chinese (Traditional, Taiwan)", native: "中文（繁體）", group: "World languages" },
  { code: "zh-HK", label: "Cantonese (Hong Kong)", native: "粵語", group: "World languages" },
  { code: "ja-JP", label: "Japanese", native: "日本語", group: "World languages" },
  { code: "ko-KR", label: "Korean", native: "한국어", group: "World languages" },
  { code: "it-IT", label: "Italian", native: "Italiano", group: "World languages" },
  { code: "tr-TR", label: "Turkish", native: "Türkçe", group: "World languages" },
  { code: "id-ID", label: "Indonesian", native: "Bahasa Indonesia", group: "World languages" },
  { code: "ms-MY", label: "Malay", native: "Bahasa Melayu", group: "World languages" },
  { code: "th-TH", label: "Thai", native: "ไทย", group: "World languages" },
  { code: "vi-VN", label: "Vietnamese", native: "Tiếng Việt", group: "World languages" },
  { code: "fil-PH", label: "Filipino (Tagalog)", native: "Filipino", group: "World languages" },
  { code: "nl-NL", label: "Dutch", native: "Nederlands", group: "World languages" },
  { code: "pl-PL", label: "Polish", native: "Polski", group: "World languages" },
  { code: "uk-UA", label: "Ukrainian", native: "Українська", group: "World languages" },
  { code: "sv-SE", label: "Swedish", native: "Svenska", group: "World languages" },
  { code: "da-DK", label: "Danish", native: "Dansk", group: "World languages" },
  { code: "nb-NO", label: "Norwegian", native: "Norsk", group: "World languages" },
  { code: "fi-FI", label: "Finnish", native: "Suomi", group: "World languages" },
  { code: "el-GR", label: "Greek", native: "Ελληνικά", group: "World languages" },
  { code: "cs-CZ", label: "Czech", native: "Čeština", group: "World languages" },
  { code: "ro-RO", label: "Romanian", native: "Română", group: "World languages" },
  { code: "hu-HU", label: "Hungarian", native: "Magyar", group: "World languages" },
  { code: "he-IL", label: "Hebrew", native: "עברית", group: "World languages" },
  { code: "sw-KE", label: "Swahili", native: "Kiswahili", group: "World languages" },
  { code: "am-ET", label: "Amharic", native: "አማርኛ", group: "World languages" },
  { code: "ha-NG", label: "Hausa", native: "Hausa", group: "World languages" },
  { code: "yo-NG", label: "Yoruba", native: "Yorùbá", group: "World languages" },
  { code: "ig-NG", label: "Igbo", native: "Igbo", group: "World languages" },
  { code: "zu-ZA", label: "Zulu", native: "isiZulu", group: "World languages" },
  { code: "af-ZA", label: "Afrikaans", native: "Afrikaans", group: "World languages" },
  { code: "bg-BG", label: "Bulgarian", native: "Български", group: "World languages" },
  { code: "hr-HR", label: "Croatian", native: "Hrvatski", group: "World languages" },
  { code: "sk-SK", label: "Slovak", native: "Slovenčina", group: "World languages" },
  { code: "sl-SI", label: "Slovenian", native: "Slovenščina", group: "World languages" },
  { code: "sr-RS", label: "Serbian", native: "Српски", group: "World languages" },
  { code: "lt-LT", label: "Lithuanian", native: "Lietuvių", group: "World languages" },
  { code: "lv-LV", label: "Latvian", native: "Latviešu", group: "World languages" },
  { code: "et-EE", label: "Estonian", native: "Eesti", group: "World languages" },
  { code: "ca-ES", label: "Catalan", native: "Català", group: "World languages" },
  { code: "eu-ES", label: "Basque", native: "Euskara", group: "World languages" },
  { code: "gl-ES", label: "Galician", native: "Galego", group: "World languages" },
  { code: "ga-IE", label: "Irish", native: "Gaeilge", group: "World languages" },
  { code: "cy-GB", label: "Welsh", native: "Cymraeg", group: "World languages" },
  { code: "is-IS", label: "Icelandic", native: "Íslenska", group: "World languages" },
  { code: "mk-MK", label: "Macedonian", native: "Македонски", group: "World languages" },
  { code: "sq-AL", label: "Albanian", native: "Shqip", group: "World languages" },
  { code: "az-AZ", label: "Azerbaijani", native: "Azərbaycan", group: "World languages" },
  { code: "ka-GE", label: "Georgian", native: "ქართული", group: "World languages" },
  { code: "hy-AM", label: "Armenian", native: "Հայերեն", group: "World languages" },
  { code: "kk-KZ", label: "Kazakh", native: "Қазақша", group: "World languages" },
  { code: "uz-UZ", label: "Uzbek", native: "O‘zbek", group: "World languages" },
  { code: "mn-MN", label: "Mongolian", native: "Монгол", group: "World languages" },
  { code: "km-KH", label: "Khmer", native: "ខ្មែរ", group: "World languages" },
  { code: "lo-LA", label: "Lao", native: "ລາວ", group: "World languages" },
  { code: "my-MM", label: "Burmese", native: "မြန်မာ", group: "World languages" },
  { code: "ckb-IQ", label: "Kurdish (Sorani)", native: "کوردی", group: "World languages" },
];
const POPULAR_LANGUAGES = ["auto", "hinglish", "hi-IN", "en-IN", "ur-PK", "bn-IN", "ta-IN", "te-IN", "mr-IN", "ar-SA", "es-ES", "fr-FR"];

function languageOption(code: string): LangOption {
  return LANGUAGES.find((l) => l.code === code) ?? { code, label: code, native: code, group: "" };
}
/** BCP-47 tag to hand the mic / TTS for a settings language value. */
function speechCodeFor(code: string): string {
  if (code === "auto") return (typeof navigator !== "undefined" && navigator.language) || "en-IN";
  if (code === "hinglish") return "en-IN";
  return code;
}
/** Best-effort language of typed/spoken text, by script then common words. */
function detectTextLanguage(text: string): string {
  if (/[\u3040-\u30ff]/.test(text)) return "ja-JP";
  if (/[\uac00-\ud7af]/.test(text)) return "ko-KR";
  if (/[\u4e00-\u9fff]/.test(text)) return "zh-CN";
  if (/[\u0900-\u097f]/.test(text)) return "hi-IN";
  if (/[\u0980-\u09ff]/.test(text)) return "bn-IN";
  if (/[\u0a00-\u0a7f]/.test(text)) return "pa-IN";
  if (/[\u0a80-\u0aff]/.test(text)) return "gu-IN";
  if (/[\u0b00-\u0b7f]/.test(text)) return "or-IN";
  if (/[\u0b80-\u0bff]/.test(text)) return "ta-IN";
  if (/[\u0c00-\u0c7f]/.test(text)) return "te-IN";
  if (/[\u0c80-\u0cff]/.test(text)) return "kn-IN";
  if (/[\u0d00-\u0d7f]/.test(text)) return "ml-IN";
  if (/[\u0d80-\u0dff]/.test(text)) return "si-LK";
  if (/[\u0e00-\u0e7f]/.test(text)) return "th-TH";
  if (/[\u0590-\u05ff]/.test(text)) return "he-IL";
  if (/[\u0370-\u03ff]/.test(text)) return "el-GR";
  if (/[\u0400-\u04ff]/.test(text)) return /[іїєґ]/i.test(text) ? "uk-UA" : "ru-RU";
  if (/[\u0600-\u06ff]/.test(text)) {
    if (/[ٹڈڑےھں]/.test(text)) return "ur-PK";
    if (/[پچگژ]/.test(text)) return "fa-IR";
    return "ar-SA";
  }
  const t = ` ${text.toLowerCase()} `;
  if (HINDI_WORDS.some((w) => t.includes(` ${w} `))) return "hinglish";
  if (/\b(hola|gracias|qué|cómo|buenos|por favor|quiero)\b/.test(t)) return "es-ES";
  if (/\b(bonjour|merci|comment|pourquoi|s'il vous plaît|je veux)\b/.test(t)) return "fr-FR";
  if (/\b(hallo|danke|wie geht|warum|ich möchte|bitte)\b/.test(t)) return "de-DE";
  if (/\b(olá|obrigado|como você|por favor|quero)\b/.test(t)) return "pt-BR";
  if (/\b(ciao|grazie|come stai|per favore|voglio)\b/.test(t)) return "it-IT";
  if (/\b(merhaba|teşekkür|nasıl|istiyorum|lütfen)\b/.test(t)) return "tr-TR";
  if (/\b(halo|terima kasih|bagaimana|tolong|saya mau)\b/.test(t)) return "id-ID";
  return "en-IN";
}
/** Instruction sent to the AI actions so replies come back in the right language. */
function replyLanguageInstruction(code: string, userText: string): string {
  if (code === "auto") {
    const detected = detectTextLanguage(userText);
    const label = detected === "hinglish" ? "Hinglish (Roman Hindi mixed with English)" : `${languageOption(detected).label} (${detected})`;
    return `Auto-detect: the user is using ${label}. Reply in that same language.`;
  }
  if (code === "hinglish") return "Reply in Hinglish — Roman Hindi mixed with English, the way the user writes.";
  const opt = languageOption(code);
  return `Reply only in ${opt.label} (${opt.native}, ${code}), even if the user wrote in another language. Keep app names, numbers and quoted text unchanged.`;
}
/** Local command replies are written in English/Hinglish; anything else gets translated. */
function replyNeedsTranslation(code: string, userText: string): boolean {
  const effective = code === "auto" ? detectTextLanguage(userText) : code;
  return effective !== "hinglish" && !effective.startsWith("en");
}
const LANGUAGE_GREETINGS: Record<string, string> = {
  hinglish: "Hello! Main SkyVoice hu, SUHEL ANSARI ne mujhe banaya hai. Bolo, kya karna hai?",
  "hi-IN": "नमस्ते! मैं SkyVoice हूँ, मुझे SUHEL ANSARI ने बनाया है। बोलिए, क्या करना है?",
  "ur-PK": "السلام علیکم! میں SkyVoice ہوں، مجھے SUHEL ANSARI نے بنایا ہے۔ بتائیے، کیا کرنا ہے؟",
  "ur-IN": "السلام علیکم! میں SkyVoice ہوں، مجھے SUHEL ANSARI نے بنایا ہے۔ بتائیے، کیا کرنا ہے؟",
  "bn-IN": "নমস্কার! আমি SkyVoice, আমাকে SUHEL ANSARI তৈরি করেছেন। বলুন, কী করতে হবে?",
  "ta-IN": "வணக்கம்! நான் SkyVoice, என்னை SUHEL ANSARI உருவாக்கினார். சொல்லுங்கள், என்ன செய்ய வேண்டும்?",
  "te-IN": "నమస్కారం! నేను SkyVoice, నన్ను SUHEL ANSARI తయారు చేశారు. చెప్పండి, ఏమి చేయాలి?",
  "mr-IN": "नमस्कार! मी SkyVoice आहे, मला SUHEL ANSARI यांनी बनवले आहे. सांगा, काय करायचे आहे?",
  "gu-IN": "નમસ્તે! હું SkyVoice છું, મને SUHEL ANSARI એ બનાવ્યું છે. કહો, શું કરવું છે?",
  "pa-IN": "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ SkyVoice ਹਾਂ, ਮੈਨੂੰ SUHEL ANSARI ਨੇ ਬਣਾਇਆ ਹੈ। ਦੱਸੋ, ਕੀ ਕਰਨਾ ਹੈ?",
  "kn-IN": "ನಮಸ್ಕಾರ! ನಾನು SkyVoice, ನನ್ನನ್ನು SUHEL ANSARI ಮಾಡಿದ್ದಾರೆ. ಹೇಳಿ, ಏನು ಮಾಡಬೇಕು?",
  "ml-IN": "നമസ്കാരം! ഞാൻ SkyVoice ആണ്, എന്നെ SUHEL ANSARI ഉണ്ടാക്കി. പറയൂ, എന്ത് ചെയ്യണം?",
  "ar-SA": "مرحباً! أنا SkyVoice، صنعني SUHEL ANSARI. قل لي، ماذا تريد أن أفعل؟",
  "es-ES": "¡Hola! Soy SkyVoice, creado por SUHEL ANSARI. Dime, ¿qué quieres hacer?",
  "fr-FR": "Bonjour ! Je suis SkyVoice, créé par SUHEL ANSARI. Dites-moi, que voulez-vous faire ?",
  "de-DE": "Hallo! Ich bin SkyVoice, erstellt von SUHEL ANSARI. Sag mir, was soll ich tun?",
  "pt-BR": "Olá! Eu sou o SkyVoice, criado por SUHEL ANSARI. Me diga, o que você quer fazer?",
  "ru-RU": "Привет! Я SkyVoice, меня создал SUHEL ANSARI. Скажи, что нужно сделать?",
  "zh-CN": "你好！我是 SkyVoice，由 SUHEL ANSARI 创建。告诉我，你想做什么？",
  "ja-JP": "こんにちは！私はSkyVoiceです。SUHEL ANSARIが作りました。何をしましょうか？",
  "ko-KR": "안녕하세요! 저는 SkyVoice입니다. SUHEL ANSARI가 만들었습니다. 무엇을 할까요?",
  "it-IT": "Ciao! Sono SkyVoice, creato da SUHEL ANSARI. Dimmi, cosa vuoi fare?",
  "tr-TR": "Merhaba! Ben SkyVoice, SUHEL ANSARI tarafından yapıldım. Söyle, ne yapmamı istersin?",
  "id-ID": "Halo! Saya SkyVoice, dibuat oleh SUHEL ANSARI. Katakan, apa yang ingin kamu lakukan?",
};

const CHIPS = [
  "Show me my next meeting",
  "WhatsApp kholo",
  "Can you pull up the reviews?",
  "Reminder banao kal 5 baje gym",
  "YouTube par lo-fi music chalao",
  "2 minute ka timer lagao",
  "Aaj ka mausam kaisa hai?",
  "Ek joke sunao",
];

/* ---------------- AI agent manager ---------------- */
type Device = State["devices"][number];
type Plan = State["plans"][number];
type Routine = State["routines"][number];
type Platform = Device["platform"];

const PLATFORM_META: Record<Platform, { label: string; setup: string[] }> = {
  mac: {
    label: "Mac",
    setup: [
      "Open SkyVoice in Safari or Chrome on your Mac.",
      "Safari: File → Add to Dock. Chrome: Install icon in the address bar.",
      "Allow microphone when asked, then tap the voice bar and speak.",
      "For full Mac control, turn on System Settings → Accessibility → Voice Control — SkyVoice plans the steps, Voice Control clicks.",
    ],
  },
  iphone: {
    label: "iPhone",
    setup: [
      "Open SkyVoice in Safari on your iPhone.",
      "Share → Add to Home Screen, so it opens like an app.",
      "Tap the aA icon → Website Settings → Microphone → Allow.",
      "For system actions, Siri still runs the phone — SkyVoice manages your plans, reminders and routines.",
    ],
  },
  android: {
    label: "Android",
    setup: [
      "Open SkyVoice in Chrome on your Android phone.",
      "⋮ menu → Add to Home screen / Install app.",
      "Allow microphone when SkyVoice asks.",
      "Google Assistant handles system actions; SkyVoice manages plans, reminders and routines across devices.",
    ],
  },
  web: {
    label: "Web",
    setup: [
      "Open SkyVoice in any modern browser — nothing to install.",
      "Bookmark it, or install it as an app from the browser menu.",
      "Allow microphone for voice commands; typing always works.",
    ],
  },
  windows: {
    label: "Windows",
    setup: [
      "Open SkyVoice in Edge or Chrome on your PC.",
      "Edge: ⋯ → Apps → Install this site as an app.",
      "Allow microphone when asked, then speak your command.",
    ],
  },
};

const STATUS_META: Record<Device["status"], { label: string; classes: string }> = {
  ready: { label: "Ready", classes: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40" },
  setup: { label: "Setup pending", classes: "bg-amber-400/15 text-amber-200 ring-amber-400/40" },
  offline: { label: "Offline", classes: "bg-white/5 text-[var(--dim)] ring-[var(--border)]" },
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "iphone";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh|Mac OS X/.test(ua)) return "mac";
  if (/Windows/.test(ua)) return "windows";
  return "web";
}

const AGENT_CHIPS = [
  "Mere devices ka status batao",
  "Kal ka din plan karo",
  "What can you manage for me?",
  "Routine kaise banau?",
];

const PERMISSION_GUIDES: { platform: string; icon: PlatformIconName; steps: string[] }[] = [
  {
    platform: "iPhone / iPad",
    icon: "iphone",
    steps: [
      "SkyVoice ko Safari me kholo, phir Share → Add to Home Screen.",
      "Settings → Privacy & Security → Microphone → Safari (ya SkyVoice) ON karo. Camera aur Location bhi wahi se ON karo.",
      "Safari ke andar: address bar ke paas wale icon → Website Settings → Microphone / Camera / Location → Allow.",
      "Notifications: Settings → Notifications → SkyVoice → Allow Notifications.",
      "Phir SkyVoice kholkar bas bolo — 'WhatsApp kholo'. Wake phrase ON karke 'Hey Sky' bolkar bhi chala sakte ho (page open rehna chahiye).",
    ],
  },
  {
    platform: "Android",
    icon: "android",
    steps: [
      "SkyVoice ko Chrome me kholo → ⋮ → Add to Home screen / Install app.",
      "Settings → Apps → SkyVoice (ya Chrome) → Permissions → Microphone, Camera, Location, Notifications → Allow.",
      "Chrome ke andar: address bar ke lock icon → Permissions → Microphone / Camera / Location → Allow.",
      "Phir bas bolo — 'YouTube kholo', 'Maps kholo', sab voice se khulega.",
    ],
  },
  {
    platform: "Mac",
    icon: "mac",
    steps: [
      "SkyVoice ko Safari ya Chrome me kholo; Safari: File → Add to Dock, Chrome: Install app.",
      "System Settings → Privacy & Security → Microphone → Safari/Chrome ON. Camera aur Location Services bhi wahi ON karo.",
      "Full voice control ke liye: System Settings → Accessibility → Voice Control → ON. Phir Mac ko bolkar click/type kar sakte ho, aur SkyVoice plans/commands sambhalega.",
      "Notifications: System Settings → Notifications → SkyVoice/Safari → Allow.",
    ],
  },
  {
    platform: "Windows",
    icon: "windows",
    steps: [
      "SkyVoice ko Edge ya Chrome me kholo → Install this site as an app.",
      "Settings → Privacy & security → Microphone → 'Let apps access your microphone' ON, aur browser ko allow karo. Camera aur Location bhi wahi se ON karo.",
      "Notifications: Settings → System → Notifications → SkyVoice/Edge ON.",
      "Windows Voice Access (Settings → Accessibility → Speech) se poora PC bolkar chala sakte ho; SkyVoice commands aur agent plans sambhalega.",
    ],
  },
  {
    platform: "Web (koi bhi browser)",
    icon: "web",
    steps: [
      "Address bar ke lock/site icon par tap karo → Site settings → Microphone, Camera, Location, Notifications → Allow.",
      "Permission milte hi upar wale Allow buttons green ho jayenge.",
      "Phir mic dabao ya wake phrase ON karke bas bolo — apps, sites, search, call, sab khulega.",
    ],
  },
];

let turnId = 1;

export function App() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });

  const [settings, setSettings] = useState<Settings>({
    language: "en-IN", wakePhrase: "hey sky", voiceName: "", rate: 1, speakReplies: true, accent: "cyan",
  });
  const settingsLoaded = useRef(false);
  useEffect(() => {
    if (state.data && !settingsLoaded.current) {
      settingsLoaded.current = true;
      setSettings(state.data.settings);
    }
  }, [state.data]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", ACCENTS[settings.accent] ?? "#38bdf8");
  }, [settings.accent]);

  const devices = useMemo(() => state.data?.devices ?? [], [state.data]);
  const plans = useMemo(() => state.data?.plans ?? [], [state.data]);
  const routines = useMemo(() => state.data?.routines ?? [], [state.data]);
  const activity = state.data?.activity ?? [];
  const items = useMemo(() => state.data?.items ?? [], [state.data]);
  const history = state.data?.history ?? [];
  const isOwner = state.data?.isOwner ?? false;

  const [turns, setTurns] = useState<Turn[]>([
    { id: 0, role: "sky", text: "Hello, I'm SkyVoice. Tap the mic and say 'WhatsApp kholo' or 'Show me my next meeting' — or type a command below. All languages work — pick yours in Settings, or choose Auto detect." },
  ]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [wakeOn, setWakeOn] = useState(false);
  const [interim, setInterim] = useState("");
  const [micHelp, setMicHelp] = useState("");
  const [notice, setNotice] = useState("");
  const [thinking, setThinking] = useState(false);
  const [timerLeft, setTimerLeft] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [recordedUrl, setRecordedUrl] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [listTab, setListTab] = useState<Item["kind"]>("reminder");
  const [newItemText, setNewItemText] = useState("");
  const [newItemDue, setNewItemDue] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [devicePlatform, setDevicePlatform] = useState<Platform>("mac");
  const [planGoal, setPlanGoal] = useState("");
  const [planDeviceId, setPlanDeviceId] = useState<string>("");
  const [routineName, setRoutineName] = useState("");
  const [routineTime, setRoutineTime] = useState("09:00");
  const [routineAction, setRoutineAction] = useState("");
  const [routineDeviceId, setRoutineDeviceId] = useState<string>("");
  const [agentTurns, setAgentTurns] = useState<Turn[]>([
    { id: -1, role: "sky", text: "Main aapka SkyVoice AI Agent hu. Main aapke Mac, iPhone, Android aur Web devices, plans, routines aur reminders manage karta hu. Kuch bhi puchho — kisi bhi language me, jawab wahi language me milega." },
  ]);
  const [agentInput, setAgentInput] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const [langQuery, setLangQuery] = useState("");
  const [agentThinking, setAgentThinking] = useState(false);
  const [permStatus, setPermStatus] = useState<Record<string, string>>({
    microphone: "unknown", camera: "unknown", geolocation: "unknown", notifications: "unknown",
  });
  const [myLocation, setMyLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [cameraPreview, setCameraPreview] = useState(false);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const firedRoutinesRef = useRef<Set<string>>(new Set());

  const recognitionRef = useRef<Recognition | null>(null);
  const wakeOnRef = useRef(false);
  const awaitingRef = useRef(false);
  const pendingReviewsRef = useRef(false);
  const notifiedRef = useRef<Set<number>>(new Set());
  const cameraRef = useRef<HTMLInputElement>(null);
  const recordRef = useRef<HTMLInputElement>(null);
  const turnsEndRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const load = () => setVoices(window.speechSynthesis?.getVoices() ?? []);
    load();
    window.speechSynthesis?.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", load);
  }, []);

  useEffect(() => {
    turnsEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, thinking]);

  const logMutation = useMutation({
    mutationFn: (args: { text: string; reply: string; kind: string }) => api.logCommand(args),
    onSettled: invalidate,
    onError: () => {},
  });
  const addItemMutation = useMutation({
    mutationFn: (args: { kind: Item["kind"]; text: string; dueAt: string | null }) => api.addItem(args),
    onSettled: invalidate,
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not save — please try again."),
  });
  const toggleMutation = useMutation({
    mutationFn: (args: { id: number; done: boolean }) => api.toggleItem(args),
    onSettled: invalidate,
    onError: () => setNotice("Could not update — please try again."),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteItem({ id }),
    onSettled: invalidate,
    onError: () => setNotice("Could not delete — please try again."),
  });
  const clearHistoryMutation = useMutation({
    mutationFn: () => api.clearHistory({}),
    onSettled: invalidate,
    onError: () => setNotice("Could not clear history."),
  });
  const saveSettingsMutation = useMutation({
    mutationFn: (s: Settings) => api.saveSettings(s),
    onSuccess: () => setNotice("Settings saved ✓"),
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not save settings."),
  });

  const agentError = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "Agent action failed — please try again.");
  const addDeviceMutation = useMutation({
    mutationFn: (args: { name: string; platform: Platform; note: string }) => api.addDevice(args),
    onSettled: invalidate,
    onError: agentError,
  });
  const deviceStatusMutation = useMutation({
    mutationFn: (args: { id: number; status: Device["status"] }) => api.updateDeviceStatus(args),
    onSettled: invalidate,
    onError: agentError,
  });
  const deleteDeviceMutation = useMutation({
    mutationFn: (id: number) => api.deleteDevice({ id }),
    onSettled: invalidate,
    onError: agentError,
  });
  const createPlanMutation = useMutation({
    mutationFn: (args: { goal: string; deviceId: number | null; language: string }) => api.createPlan(args),
    onSettled: invalidate,
    onSuccess: (res) => {
      setNotice(`Agent plan ready: ${res.title} ✓`);
      speak(res.reply);
    },
    onError: agentError,
  });
  const toggleStepMutation = useMutation({
    mutationFn: (args: { planId: number; stepIndex: number; done: boolean }) => api.togglePlanStep(args),
    onSettled: invalidate,
    onError: agentError,
  });
  const deletePlanMutation = useMutation({
    mutationFn: (id: number) => api.deletePlan({ id }),
    onSettled: invalidate,
    onError: agentError,
  });
  const addRoutineMutation = useMutation({
    mutationFn: (args: { name: string; time: string; actionText: string; deviceId: number | null }) =>
      api.addRoutine(args),
    onSettled: invalidate,
    onError: agentError,
  });
  const toggleRoutineMutation = useMutation({
    mutationFn: (args: { id: number; enabled: boolean }) => api.toggleRoutine(args),
    onSettled: invalidate,
    onError: agentError,
  });
  const deleteRoutineMutation = useMutation({
    mutationFn: (id: number) => api.deleteRoutine({ id }),
    onSettled: invalidate,
    onError: agentError,
  });
  const logActivityMutation = useMutation({
    mutationFn: (args: { text: string; kind: string }) => api.logActivity(args),
    onSettled: invalidate,
    onError: () => {},
  });
  const clearActivityMutation = useMutation({
    mutationFn: () => api.clearActivity({}),
    onSettled: invalidate,
    onError: agentError,
  });

  function beep(freq = 880) {
    try {
      const Ctx = window.AudioContext ??
        (window as unknown as Record<string, typeof AudioContext>)["webkitAudioContext"];
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch { /* no audio */ }
  }

  function speak(text: string) {
    const s = settingsRef.current;
    if (!s.speakReplies || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    // Auto: speak in the language the reply itself is written in.
    const target = s.language === "auto"
      ? speechCodeFor(detectTextLanguage(text))
      : speechCodeFor(s.language);
    utter.lang = target;
    utter.rate = s.rate;
    const available = voices.length ? voices : window.speechSynthesis.getVoices();
    const prefix = target.split("-")[0]?.toLowerCase() ?? "";
    const chosen = available.find((v) => v.name === s.voiceName);
    // Use the picked voice only if it matches the language; otherwise pick the
    // best matching device voice so e.g. Tamil is not read in an English voice.
    const voice =
      (chosen && chosen.lang.toLowerCase().startsWith(prefix) ? chosen : undefined) ??
      available.find((v) => v.lang.toLowerCase() === target.toLowerCase()) ??
      available.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
      chosen;
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
  }

  /** Translate a built-in command reply into the chosen/detected language. */
  async function localizeReply(reply: string, userText: string): Promise<string> {
    const code = settingsRef.current.language;
    if (!replyNeedsTranslation(code, userText)) return reply;
    try {
      const res = await api.translateReply({
        text: reply,
        language: replyLanguageInstruction(code, userText),
      });
      return res.reply.trim() || reply;
    } catch {
      return reply; // offline / guest fallback: original reply still shows
    }
  }

  function addTurn(role: Turn["role"], text: string, card?: Card): number {
    const id = turnId++;
    setTurns((prev) => [...prev.slice(-40), { id, role, text, card }]);
    return id;
  }

  async function runCommand(rawText: string) {
    const text = rawText.trim();
    if (!text) return;
    setInterim("");
    addTurn("user", text);

    if (pendingReviewsRef.current) {
      pendingReviewsRef.current = false;
      const card: Card = {
        label: `Reviews: ${text}`,
        href: `https://www.google.com/search?q=${encodeURIComponent(text + " reviews")}`,
      };
      window.open(card.href, "_blank");
      const reply = await localizeReply(`Pulling up reviews for ${text}.`, text);
      addTurn("sky", reply, card);
      speak(reply);
      logMutation.mutate({ text, reply, kind: "reviews" });
      return;
    }

    const intent = parseCommand(text, items);
    if (intent.type === "ask") {
      setThinking(true);
      try {
        const { reply } = await api.ask({ question: text, language: replyLanguageInstruction(settingsRef.current.language, text) });
        addTurn("sky", reply);
        speak(reply);
        logMutation.mutate({ text, reply, kind: "ask" });
      } catch {
        const reply = "Sorry, I could not answer just now. Check your connection and try again — or say 'help' to see commands.";
        addTurn("sky", reply);
        speak(reply);
        logMutation.mutate({ text, reply, kind: "ask-failed" });
      } finally {
        setThinking(false);
      }
      return;
    }

    // Act first (so window.open stays inside the tap/voice gesture), then
    // show + speak the reply in the chosen/detected language.
    if (intent.type === "open") window.open(intent.card.href, "_blank");
    if (intent.type === "item") {
      addItemMutation.mutate({ kind: intent.itemKind, text: intent.text, dueAt: intent.dueAt });
    }
    if (intent.type === "timer") setTimerLeft(intent.seconds);
    if (intent.type === "camera") cameraRef.current?.click();
    if (intent.type === "scroll") window.scrollBy({ top: intent.dir * window.innerHeight * 0.7, behavior: "smooth" });
    if (intent.type === "pendingReviews") pendingReviewsRef.current = true;
    if (intent.kind === "stop") window.speechSynthesis?.cancel();

    const reply = await localizeReply(intent.reply, text);
    addTurn("sky", reply, intent.type === "open" || intent.type === "reply" ? intent.card : undefined);
    if (intent.kind !== "stop") speak(reply);
    logMutation.mutate({ text, reply, kind: intent.kind });
  }
  const runCommandRef = useRef(runCommand);
  runCommandRef.current = runCommand;

  async function askAgent(message: string) {
    const text = message.trim();
    if (!text) {
      setNotice("Agent ko kuch likho pehle — jaise 'Mere devices ka status batao'.");
      return;
    }
    setAgentTurns((prev) => [...prev.slice(-30), { id: turnId++, role: "user", text }]);
    setAgentThinking(true);
    try {
      const { reply } = await api.agentChat({ message: text, language: replyLanguageInstruction(settingsRef.current.language, text) });
      setAgentTurns((prev) => [...prev.slice(-30), { id: turnId++, role: "sky", text: reply }]);
      speak(reply);
    } catch {
      setAgentTurns((prev) => [...prev.slice(-30), {
        id: turnId++, role: "sky",
        text: "Sorry, agent abhi jawab nahi de paya. Connection check karke dobara try karo.",
      }]);
    } finally {
      setAgentThinking(false);
    }
  }

  // Routines fire at their time while this page is open (once per day each).
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      for (const routine of routines) {
        if (!routine.enabled || routine.time !== hhmm) continue;
        const key = `${routine.id}-${now.toDateString()}`;
        if (firedRoutinesRef.current.has(key)) continue;
        firedRoutinesRef.current.add(key);
        const device = devices.find((d) => d.id === routine.deviceId);
        const message = `Routine "${routine.name}"${device ? ` on ${device.name}` : ""}: ${routine.actionText}`;
        addTurn("sky", `🤖 ${message}`);
        speak(message);
        beep(990);
        setNotice(`🤖 ${message}`);
        logActivityMutation.mutate({ text: `Routine ran: ${routine.name} — ${routine.actionText}`, kind: "routine" });
        void runCommandRef.current(routine.actionText);
      }
    };
    const id = setInterval(check, 20000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routines, devices]);

  // Timer countdown
  useEffect(() => {
    if (timerLeft === null) return;
    if (timerLeft <= 0) {
      setTimerLeft(null);
      beep(660);
      setTimeout(() => beep(990), 400);
      addTurn("sky", "⏰ Time's up! Your timer is done.");
      speak("Time's up! Your timer is done.");
      return;
    }
    const id = setTimeout(() => setTimerLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerLeft]);

  // Reminder due alerts while page is open
  useEffect(() => {
    const check = () => {
      for (const item of items) {
        if (item.done || !item.dueAt || notifiedRef.current.has(item.id)) continue;
        if (new Date(item.dueAt).getTime() <= Date.now()) {
          notifiedRef.current.add(item.id);
          addTurn("sky", `🔔 Reminder: ${item.text}`);
          speak(`Reminder: ${item.text}`);
          beep(880);
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("SkyVoice reminder", { body: item.text });
          }
        }
      }
    };
    check();
    const id = setInterval(check, 20000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  async function ensureMicPermission(): Promise<boolean> {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return true; // let recognition try
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((tr) => tr.stop());
      return true;
    } catch {
      return false;
    }
  }

  function micGuidance(reason: string) {
    setMicHelp(
      `${reason} On iPhone: open this page in Safari, tap the icon beside the address bar → Website Settings → Microphone → Allow, refresh, then tap the mic. The in-app browser can block the microphone. Meanwhile you can type commands below, or use "Test mic by recording".`,
    );
  }

  async function startListening(wakeMode: boolean) {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      micGuidance("This browser does not support voice recognition.");
      document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const granted = await ensureMicPermission();
    if (!granted) {
      micGuidance("Microphone permission was not granted.");
      document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setMicHelp("");
    recognitionRef.current?.stop();
    const rec = new Ctor();
    rec.lang = speechCodeFor(settingsRef.current.language);
    rec.interimResults = true;
    rec.continuous = wakeMode;
    recognitionRef.current = rec;
    setListening(true);
    rec.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (!result) continue;
        const transcript = result[0].transcript.trim();
        if (!result.isFinal) {
          interimText += transcript;
          continue;
        }
        if (wakeMode && !awaitingRef.current) {
          const phrase = settingsRef.current.wakePhrase.toLowerCase();
          const lower = transcript.toLowerCase();
          if (lower.includes(phrase)) {
            const rest = lower.split(phrase)[1]?.trim() ?? "";
            beep(990);
            if (rest.length > 2) {
              void runCommandRef.current(rest);
            } else {
              awaitingRef.current = true;
              setInterim("Yes? Go ahead…");
              speak("Yes?");
            }
          }
        } else {
          awaitingRef.current = false;
          if (transcript) void runCommandRef.current(transcript);
          if (!wakeMode) rec.stop();
        }
      }
      if (interimText) setInterim(interimText);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        micGuidance("The microphone is blocked.");
        wakeOnRef.current = false;
        setWakeOn(false);
      } else if (e.error === "language-not-supported") {
        const opt = languageOption(settingsRef.current.language);
        setNotice(`Is browser me ${opt.label} voice recognition support nahi hai. Settings me Auto detect ya koi aur language chuno — typing se har language chalegi.`);
        wakeOnRef.current = false;
        setWakeOn(false);
      } else if (e.error === "no-speech") {
        setInterim(wakeMode ? `Listening for "${settingsRef.current.wakePhrase}"…` : "I didn't hear anything — try again.");
      } else if (e.error !== "aborted") {
        setNotice(`Mic error: ${e.error}. Please try again.`);
      }
    };
    rec.onend = () => {
      if (wakeMode && wakeOnRef.current) {
        try { rec.start(); } catch { setListening(false); }
      } else {
        setListening(false);
        setInterim("");
      }
    };
    try {
      rec.start();
      if (wakeMode) setInterim(`Listening for "${settingsRef.current.wakePhrase}"…`);
    } catch {
      setListening(false);
    }
  }

  function stopListening() {
    wakeOnRef.current = false;
    setWakeOn(false);
    awaitingRef.current = false;
    recognitionRef.current?.stop();
    setListening(false);
    setInterim("");
  }

  function toggleWake() {
    if (wakeOn) {
      stopListening();
    } else {
      wakeOnRef.current = true;
      setWakeOn(true);
      void startListening(true);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) {
      setNotice("Type or say something first — like 'WhatsApp kholo'.");
      return;
    }
    setInput("");
    setNotice("");
    void runCommand(text);
  }

  /* ---------- permissions centre ---------- */
  async function refreshPermissions() {
    const next: Record<string, string> = { ...permStatus };
    if ("Notification" in window) {
      next["notifications"] = Notification.permission === "granted" ? "granted"
        : Notification.permission === "denied" ? "denied" : "prompt";
    } else {
      next["notifications"] = "unsupported";
    }
    if (navigator.permissions?.query) {
      for (const name of ["microphone", "camera", "geolocation"] as const) {
        try {
          const result = await navigator.permissions.query({ name: name as PermissionName });
          next[name] = result.state;
          result.onchange = () => setPermStatus((prev) => ({ ...prev, [name]: result.state }));
        } catch {
          next[name] = "unknown";
        }
      }
    }
    setPermStatus(next);
  }
  const refreshPermissionsRef = useRef(refreshPermissions);
  refreshPermissionsRef.current = refreshPermissions;
  useEffect(() => {
    void refreshPermissionsRef.current();
  }, []);

  async function allowMic() {
    const granted = await ensureMicPermission();
    if (granted) {
      setNotice("Microphone allowed ✓ Ab bas bolo — 'WhatsApp kholo', 'YouTube kholo', sab voice se khulega.");
      speak("Microphone allowed. Ab bas bolo, sab khul jayega.");
    } else {
      micGuidance("Microphone permission was not granted.");
    }
    void refreshPermissions();
  }

  async function allowCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      previewStreamRef.current = stream;
      setCameraPreview(true);
      setNotice("Camera allowed ✓ Preview neeche dikh raha hai. 'Camera kholo' bolne par photo le sakte ho.");
      setTimeout(() => {
        if (previewVideoRef.current) previewVideoRef.current.srcObject = stream;
      }, 50);
    } catch {
      setNotice("Camera permission nahi mili. Browser ki site settings me Camera → Allow karo, phir dobara try karo.");
    }
    void refreshPermissions();
  }

  function stopCameraPreview() {
    previewStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    previewStreamRef.current = null;
    setCameraPreview(false);
  }

  function allowLocation() {
    if (!navigator.geolocation) {
      setNotice("Is browser me location support nahi hai.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setNotice("Location allowed ✓ 'Mere paas ka rasta' type commands ab sahi jagah dikhayenge.");
        void refreshPermissions();
      },
      () => {
        setNotice("Location permission nahi mili. Browser ki site settings me Location → Allow karo.");
        void refreshPermissions();
      },
      { timeout: 10000 },
    );
  }

  async function allowNotifications() {
    if (!("Notification" in window)) {
      setNotice("Is browser me notifications support nahi hai — SkyVoice open rakho, alerts page par aayenge.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotice(permission === "granted"
      ? "Notifications allowed ✓ Reminder time par alert milega."
      : "Notifications allow nahi hue. Browser settings me Notifications → Allow karo.");
    void refreshPermissions();
  }

  async function downloadSource() {
    try {
      const res = await api.downloadSource({});
      if (!res.ok) {
        setNotice(res.message);
        return;
      }
      downloadBlob(makeZip(res.files), "skyvoice-source.zip");
      setNotice(`Source ZIP downloaded (${res.files.length} files) ✓`);
    } catch {
      setNotice("Source download failed — please try again.");
    }
  }

  function downloadGuide() {
    const guide = [
      "SkyVoice — Your computer, by voice",
      "Built by SUHEL ANSARI",
      "",
      "SkyVoice is a web app. There is no .dmg or .exe installer — it runs in your browser on every platform.",
      "",
      "macOS: Open SkyVoice in Safari/Chrome → File → Add to Dock (Safari) or Install app (Chrome).",
      "Windows: Open in Edge/Chrome → ⋯ menu → Apps → Install this site as an app.",
      "Linux: Open in Chrome/Chromium → Install app icon in the address bar.",
      "iPhone: Open in Safari → Share → Add to Home Screen. Allow Microphone in Website Settings for voice.",
      "Android: Open in Chrome → ⋮ menu → Add to Home screen / Install app.",
      "",
      "Voice commands (all languages — Settings me apni language chuno, ya Auto detect):",
      "- Show me my next meeting",
      "- WhatsApp kholo / YouTube kholo / Instagram kholo",
      "- Can you pull up the reviews?",
      "- Reminder banao kal 5 baje gym",
      "- Note karo: passport renewal December me hai",
      "- 2 minute ka timer lagao",
      "- Call 98765 43210",
      "- Aaj ka mausam kaisa hai?",
      "- Kuch bhi puchho — SkyVoice jawab degi.",
    ].join("\n");
    downloadBlob(new Blob([guide], { type: "text/plain" }), "skyvoice-setup-guide.txt");
  }

  const tabItems = items.filter((i) => i.kind === listTab);
  const pillText = listening
    ? interim || (wakeOn ? `Listening for "${settings.wakePhrase}"…` : "Listening… speak now")
    : "Tap and say: “Show me my next meeting”";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="#071633" />

      {/* ---------- HERO ---------- */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#0a2150] via-[#071633] to-[#050d22]">
        {STARS.map((s, i) => (
          <span key={i} className="star absolute rounded-full bg-white"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }} />
        ))}
        <div className="absolute right-[8%] top-10 h-14 w-14 rounded-full bg-[#e2e8f0] opacity-90 shadow-[0_0_50px_18px_rgba(226,232,240,0.25)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-5 pb-56 pt-14 text-center sm:pt-20">
          <div className="rise-in flex flex-col items-center">
            <PeakMark size={72} />
            <h1 className="mt-5 text-6xl font-extrabold tracking-tight text-white sm:text-7xl">SkyVoice</h1>
            <p className="mt-3 text-xl font-medium text-sky-100 sm:text-2xl">Your computer, by voice</p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--dim)] sm:text-base">
              Free to use. No API key, no sign-up. Speak in any language — Hindi,
              Hinglish, Urdu, Tamil, Arabic, Spanish — 95 options in Settings. SkyVoice opens
              apps, pulls up reviews, sets reminders and answers you in your language.
            </p>
          </div>

          <button type="button" aria-label={listening ? "Stop listening" : "Tap to talk to SkyVoice"}
            onClick={() => (listening && !wakeOn ? stopListening() : void startListening(false))}
            className={`float-pill mx-auto mt-9 flex w-full max-w-xl items-center gap-3 rounded-full bg-[#04122e]/95 py-3 pl-3 pr-5 text-left shadow-2xl ring-1 ring-white/20 backdrop-blur transition hover:ring-sky-300/60 ${listening ? "listening-ring" : ""}`}>
            <PeakMark size={38} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-snug text-white sm:text-base">{pillText}</span>
              <span className={`block text-xs ${listening ? "text-amber-300" : "text-sky-300"}`}>
                {listening ? "● Listening — tap to stop" : "Tap to talk · asks for mic permission"}
              </span>
            </span>
            <Waveform active={listening} color={listening ? "#fbbf24" : "#38bdf8"} />
          </button>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="#demo" className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--on-accent)] shadow-lg transition hover:brightness-110">
              Watch it being used
            </a>
            <a href="#assistant" className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15">
              Try commands
            </a>
            <a href="#agent" className="rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:brightness-110">
              AI Agent
            </a>
            <a href="#permissions" className="rounded-full bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:brightness-110">
              Permissions
            </a>
            <a href="#setup" className="rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15">
              Get SkyVoice
            </a>
          </div>
          <div className="mt-7 flex items-center justify-center gap-2.5" aria-hidden="true">
            {(["windows", "mac", "iphone", "android", "linux"] as PlatformIconName[]).map((p) => (
              <PlatformIcon key={p} platform={p} size={34} />
            ))}
          </div>
          <p className="mt-3 text-xs font-semibold tracking-wide text-sky-200/80">
            BUILT BY <span className="text-white">SUHEL ANSARI</span> · WINDOWS · MAC · IPHONE · ANDROID · LINUX
          </p>
        </div>
        <Mountains className="absolute bottom-0 left-0 h-48 w-full sm:h-60" />
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-5">
        {notice ? (
          <p role="status" className="mt-4 rounded-xl bg-sky-500/15 px-4 py-3 text-sm text-sky-100 ring-1 ring-sky-400/30">{notice}</p>
        ) : null}

        {!state.isPending && !isOwner ? (
          <p className="mt-4 rounded-xl bg-white/[0.04] px-4 py-3 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
            You're viewing SkyVoice as a guest — voice commands, the demo and downloads work for everyone.
            Personal reminders, notes, history and settings belong to the owner.
          </p>
        ) : null}

        {/* ---------- ASSISTANT CONSOLE ---------- */}
        <section id="assistant" className="scroll-mt-6 pt-10">
          <h2 className="text-2xl font-extrabold">Talk to SkyVoice</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">Speak or type a command — apps, search, calls, messages, reminders, timers and questions all work, in any language — Settings me apni language chuno ya Auto detect rakho.</p>

          <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="max-h-[380px] space-y-3 overflow-y-auto p-4">
              {turns.map((turn) => (
                <div key={turn.id} className={turn.role === "user" ? "flex justify-end" : "flex items-start gap-2"}>
                  {turn.role === "sky" ? <PeakMark size={26} /> : null}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    turn.role === "user"
                      ? "rounded-br-sm bg-[var(--accent)] font-medium text-[var(--on-accent)]"
                      : "rounded-bl-sm bg-white/5 text-[var(--text)]"}`}>
                    <p>{turn.text}</p>
                    {turn.card ? (
                      <a href={turn.card.href} target="_blank" rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)]">
                        {turn.card.label} ↗
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
              {thinking ? (
                <div className="flex items-center gap-2 text-sm text-[var(--dim)]">
                  <PeakMark size={26} /> Thinking…
                </div>
              ) : null}
              {photoUrl ? (
                <img src={photoUrl} alt="Photo you just took with SkyVoice" className="max-h-56 rounded-2xl" />
              ) : null}
              <div ref={turnsEndRef} />
            </div>

            {timerLeft !== null ? (
              <div className="flex items-center gap-3 border-t border-[var(--border)] bg-amber-400/10 px-4 py-2.5 text-sm font-bold text-amber-200">
                <Icon d={I.clock} size={18} />
                Timer: {Math.floor(timerLeft / 60)}:{String(timerLeft % 60).padStart(2, "0")}
                <button type="button" aria-label="Cancel timer" onClick={() => setTimerLeft(null)}
                  className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">Cancel</button>
              </div>
            ) : null}

            <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-[var(--border)] bg-[#071633] p-3">
              <button type="button" aria-label={listening ? "Stop listening" : "Start voice command"}
                onClick={() => (listening && !wakeOn ? stopListening() : void startListening(false))}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition ${
                  listening ? "listening-ring bg-amber-500" : "bg-gradient-to-br from-sky-400 to-blue-600 hover:brightness-110"}`}>
                <Icon d={I.mic} size={22} />
              </button>
              <label className="sr-only" htmlFor="command-input">Type a command</label>
              <input {...FIELDS.logCommand.text} id="command-input" value={input} onChange={(e) => setInput(e.target.value)}
                placeholder="Speak or type… e.g. 'WhatsApp kholo'"
                className="h-12 min-w-0 flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
              <button type="submit" aria-label="Send command"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-lg transition hover:brightness-110">
                <Icon d={I.send} size={20} />
              </button>
            </form>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <button key={chip} type="button" aria-label={`Try command: ${chip}`}
                onClick={() => void runCommand(chip)}
                className="rounded-full bg-white/5 px-3.5 py-2 text-xs font-semibold text-sky-100 ring-1 ring-[var(--border)] transition hover:bg-white/10">
                {chip}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-[var(--border)]">
            <button type="button" aria-label={wakeOn ? "Turn off wake phrase" : "Turn on wake phrase"}
              onClick={toggleWake}
              className={`flex items-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition sm:gap-2 sm:px-4 sm:text-sm ${
                wakeOn ? "bg-amber-400 text-slate-900" : "bg-white/10 text-white hover:bg-white/15"}`}>
              <Icon d={I.volume} size={17} />
              {wakeOn ? `Wake phrase ON — say “${settings.wakePhrase}”` : `Wake phrase: “${settings.wakePhrase}”`}
            </button>
            <button type="button" aria-label="Test microphone by recording"
              onClick={() => recordRef.current?.click()}
              className="rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15">
              Test mic by recording
            </button>
            <button type="button" aria-label="Enable reminder notifications"
              onClick={() => {
                if ("Notification" in window) {
                  void Notification.requestPermission().then((p) =>
                    setNotice(p === "granted" ? "Notifications ON ✓ You will get an alert at reminder time." : "Notifications were not allowed — keep this page open and alerts will appear here."));
                } else {
                  setNotice("This browser has no notifications — keep this page open and alerts will appear here.");
                }
              }}
              className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15">
              <Icon d={I.bell} size={17} /> Reminder alerts
            </button>
            {recordedUrl ? (
              <span className="flex items-center gap-2 text-sm text-[var(--dim)]">
                Your recording:
                <audio controls src={recordedUrl} className="h-9" aria-label="Your test recording" />
              </span>
            ) : null}
          </div>

          {micHelp ? (
            <div role="alert" className="mt-3 rounded-2xl bg-amber-400/10 p-4 text-sm leading-relaxed text-amber-100 ring-1 ring-amber-400/40">
              <p className="font-bold">Microphone not working?</p>
              <p className="mt-1">{micHelp}</p>
            </div>
          ) : null}

          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden"
            aria-label="Take a photo"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setPhotoUrl(URL.createObjectURL(file));
              e.target.value = "";
            }} />
          <input ref={recordRef} type="file" accept="audio/*" capture className="hidden"
            aria-label="Record a voice test"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setRecordedUrl(URL.createObjectURL(file));
                setNotice("Recording saved ✓ Play it below to check your mic. For commands, tap the mic button or type.");
              }
              e.target.value = "";
            }} />
        </section>

        {/* ---------- AI AGENT MANAGER ---------- */}
        <section id="agent" className="scroll-mt-6 pt-14">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-extrabold">AI Agent Manager</h2>
            <span className="flex items-center gap-2 rounded-full bg-amber-400/15 py-1 pl-1.5 pr-3 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
              <span className="flex -space-x-1.5">
                {(["mac", "iphone", "android", "windows", "web"] as Platform[]).map((p) => (
                  <PlatformIcon key={p} platform={p} size={24} />
                ))}
              </span>
              Mac · iPhone · Android · Web
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            Ek AI agent jo aapke saare devices manage karta hai — devices, multi-step plans,
            daily routines aur activity, sab ek jagah. Sach ye hai: SkyVoice ek web app hai,
            isliye ye dusre device ko bina permission full-control nahi kar sakta. Agent aapke
            tasks, plans, reminders aur routines manage karta hai, is device par apps/sites
            kholta hai, aur har platform ka native setup (Siri, Google Assistant, Mac Voice
            Control) step-by-step batata hai.
          </p>

          {/* This device */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-emerald-400/10 p-4 ring-1 ring-emerald-400/30">
            <PlatformIcon platform={detectPlatform()} size={46} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">This device — {PLATFORM_META[detectPlatform()].label}</p>
              <p className="text-xs text-emerald-200/80">● Active now — agent yahi se commands chala sakta hai.</p>
            </div>
            <button type="button" aria-label="Add this device to the agent"
              onClick={() => addDeviceMutation.mutate({
                name: `My ${PLATFORM_META[detectPlatform()].label}`,
                platform: detectPlatform(),
                note: "Added from this device",
              })}
              className="rounded-full bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-900 transition hover:brightness-110">
              Add this device
            </button>
          </div>

          {/* Device cards */}
          <h3 className="mt-8 text-lg font-extrabold">Your devices</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["mac", "iphone", "android", "web", "windows"] as Platform[]).map((p) => (
              <button key={p} type="button" aria-label={`Quick add ${PLATFORM_META[p].label}`}
                onClick={() => addDeviceMutation.mutate({ name: `My ${PLATFORM_META[p].label}`, platform: p, note: "" })}
                className="flex items-center gap-2 rounded-full bg-white/5 py-1.5 pl-1.5 pr-3.5 text-xs font-bold text-sky-100 ring-1 ring-[var(--border)] transition hover:bg-white/10">
                <PlatformIcon platform={p} size={26} /> <Icon d={I.plus} size={13} /> {PLATFORM_META[p].label}
              </button>
            ))}
          </div>
          <form className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!deviceName.trim()) {
                setNotice("Device ka naam likho — jaise 'Suhel ka MacBook'.");
                return;
              }
              addDeviceMutation.mutate({ name: deviceName.trim(), platform: devicePlatform, note: "" });
              setDeviceName("");
            }}>
            <label className="sr-only" htmlFor="device-name">Device name</label>
            <input {...FIELDS.addDevice.name} id="device-name" value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Device name — e.g. Suhel ka MacBook"
              className="h-11 min-w-[200px] flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            <label className="sr-only" htmlFor="device-platform">Device platform</label>
            <select id="device-platform" value={devicePlatform}
              onChange={(e) => setDevicePlatform(e.target.value as Platform)}
              className="h-11 rounded-full bg-[#071633] px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
              {(Object.keys(PLATFORM_META) as Platform[]).map((p) => (
                <option key={p} value={p}>{PLATFORM_META[p].label}</option>
              ))}
            </select>
            <button type="submit" aria-label="Add device"
              className="flex h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] transition hover:brightness-110">
              <Icon d={I.plus} size={16} /> Add device
            </button>
          </form>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {devices.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)] sm:col-span-2">
                Abhi koi device add nahi hai. Upar se Mac, iPhone, Android ya Web add karo —
                agent phir unke plans aur routines manage karega.
              </p>
            ) : null}
            {devices.map((device) => (
              <div key={device.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-start gap-3">
                  <PlatformIcon platform={device.platform} size={50} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{device.name}</p>
                    <p className="text-xs text-[var(--dim)]">{PLATFORM_META[device.platform].label}{device.note ? ` · ${device.note}` : ""}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${STATUS_META[device.status].classes}`}>
                    {STATUS_META[device.status].label}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`device-status-${device.id}`}>Status for {device.name}</label>
                  <select id={`device-status-${device.id}`} value={device.status}
                    onChange={(e) => deviceStatusMutation.mutate({ id: device.id, status: e.target.value as Device["status"] })}
                    className="h-10 flex-1 rounded-full bg-[#071633] px-3 text-xs font-bold text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
                    <option value="ready">Ready — SkyVoice set up hai</option>
                    <option value="setup">Setup pending</option>
                    <option value="offline">Offline</option>
                  </select>
                  <button type="button" aria-label={`Remove device ${device.name}`}
                    onClick={() => deleteDeviceMutation.mutate(device.id)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--dim)] ring-1 ring-[var(--border)] transition hover:bg-red-500/15 hover:text-red-300">
                    <Icon d={I.trash} size={16} />
                  </button>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-bold text-sky-300">
                    {PLATFORM_META[device.platform].label} setup steps
                  </summary>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--dim)]">
                    {PLATFORM_META[device.platform].setup.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </details>
              </div>
            ))}
          </div>

          {/* Agent plan generator */}
          <h3 className="mt-10 text-lg font-extrabold">Agent plan — goal bolo, steps agent banayega</h3>
          <form className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (planGoal.trim().length < 3) {
                setNotice("Apna goal likho — jaise 'Kal subah gym, phir portfolio update, shaam ko dost ko call'.");
                return;
              }
              createPlanMutation.mutate({
                goal: planGoal.trim(),
                deviceId: planDeviceId ? Number(planDeviceId) : null,
                language: replyLanguageInstruction(settings.language, planGoal.trim()),
              });
              setPlanGoal("");
            }}>
            <label className="sr-only" htmlFor="plan-goal">Your goal for the agent</label>
            <input {...FIELDS.createPlan.goal} id="plan-goal" value={planGoal}
              onChange={(e) => setPlanGoal(e.target.value)}
              placeholder="Goal — e.g. Mera kal ka din plan karo, gym + kaam + call"
              className="h-11 min-w-[220px] flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            <label className="sr-only" htmlFor="plan-device">Plan device</label>
            <select id="plan-device" value={planDeviceId} onChange={(e) => setPlanDeviceId(e.target.value)}
              className="h-11 rounded-full bg-[#071633] px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
              <option value="">Any device</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button type="submit" aria-label="Create agent plan"
              disabled={createPlanMutation.isPending}
              className="flex h-11 items-center gap-1.5 rounded-full bg-amber-400 px-5 text-sm font-bold text-slate-900 transition hover:brightness-110 disabled:opacity-50">
              {createPlanMutation.isPending ? "Planning…" : "Make plan"}
            </button>
          </form>

          <div className="mt-4 space-y-3">
            {plans.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
                Abhi koi plan nahi hai. Ek goal likho — agent use steps me todkar yahan save kar dega,
                aur aap har step tick kar sakte ho.
              </p>
            ) : null}
            {plans.map((plan: Plan) => {
              const doneCount = plan.steps.filter((s) => s.done).length;
              const device = devices.find((d) => d.id === plan.deviceId);
              return (
                <div key={plan.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold">{plan.title}</p>
                      <p className="mt-0.5 truncate text-xs text-[var(--dim)]">
                        {plan.goal}{device ? ` · ${device.name}` : ""}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                      plan.status === "done"
                        ? "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40"
                        : "bg-sky-400/15 text-sky-200 ring-sky-400/40"}`}>
                      {plan.status === "done" ? "Completed ✓" : `${doneCount}/${plan.steps.length} steps`}
                    </span>
                    <button type="button" aria-label={`Delete plan ${plan.title}`}
                      onClick={() => deletePlanMutation.mutate(plan.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] transition hover:bg-red-500/15 hover:text-red-300">
                      <Icon d={I.trash} size={16} />
                    </button>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
                      style={{ width: plan.steps.length ? `${(doneCount / plan.steps.length) * 100}%` : "0%" }} />
                  </div>
                  <div className="mt-3 space-y-2">
                    {plan.steps.map((step, i) => (
                      <div key={`${plan.id}-${i}`} className="flex items-center gap-3">
                        <button type="button"
                          aria-label={step.done ? `Mark step not done: ${step.text}` : `Mark step done: ${step.text}`}
                          onClick={() => toggleStepMutation.mutate({ planId: plan.id, stepIndex: i, done: !step.done })}
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-2 transition ${
                            step.done ? "bg-emerald-400 text-slate-900 ring-emerald-400" : "text-transparent ring-[var(--border)] hover:ring-sky-400"}`}>
                          <Icon d={I.check} size={15} />
                        </button>
                        <p className={`flex-1 text-sm leading-relaxed ${step.done ? "text-[var(--dim)] line-through" : ""}`}>
                          <span className="font-bold text-sky-300">{i + 1}.</span> {step.text}
                        </p>
                        {!step.done ? (
                          <button type="button" aria-label={`Do step now: ${step.text}`}
                            onClick={() => {
                              document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
                              void runCommand(step.text);
                            }}
                            className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/15">
                            Do it
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Routines */}
          <h3 className="mt-10 text-lg font-extrabold">Routines & automations</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Roz ek time par agent routine chalata hai jab SkyVoice open ho — jaise subah 9 baje
            “Aaj ka mausam” ya “WhatsApp kholo”.
          </p>
          <form className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!routineName.trim() || !routineAction.trim()) {
                setNotice("Routine ka naam aur action dono likho — jaise 'Morning briefing' aur 'Aaj ka mausam kaisa hai?'.");
                return;
              }
              addRoutineMutation.mutate({
                name: routineName.trim(),
                time: routineTime,
                actionText: routineAction.trim(),
                deviceId: routineDeviceId ? Number(routineDeviceId) : null,
              });
              setRoutineName("");
              setRoutineAction("");
            }}>
            <label className="sr-only" htmlFor="routine-name">Routine name</label>
            <input {...FIELDS.addRoutine.name} id="routine-name" value={routineName}
              onChange={(e) => setRoutineName(e.target.value)}
              placeholder="Routine name — e.g. Morning briefing"
              className="h-11 min-w-[180px] flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            <label className="sr-only" htmlFor="routine-time">Routine time</label>
            <input id="routine-time" type="time" value={routineTime}
              onChange={(e) => setRoutineTime(e.target.value)}
              className="h-11 rounded-full bg-white/5 px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            <label className="sr-only" htmlFor="routine-action">Routine action</label>
            <input {...FIELDS.addRoutine.actionText} id="routine-action" value={routineAction}
              onChange={(e) => setRoutineAction(e.target.value)}
              placeholder="Action — e.g. Aaj ka mausam kaisa hai?"
              className="h-11 min-w-[200px] flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            <label className="sr-only" htmlFor="routine-device">Routine device</label>
            <select id="routine-device" value={routineDeviceId} onChange={(e) => setRoutineDeviceId(e.target.value)}
              className="h-11 rounded-full bg-[#071633] px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
              <option value="">Any device</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button type="submit" aria-label="Add routine"
              className="flex h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] transition hover:brightness-110">
              <Icon d={I.plus} size={16} /> Add routine
            </button>
          </form>
          <div className="mt-3 space-y-2">
            {routines.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
                Abhi koi routine nahi hai. Pehli routine banao — jaise roz 9:00 AM “Morning briefing”.
              </p>
            ) : null}
            {routines.map((routine: Routine) => {
              const device = devices.find((d) => d.id === routine.deviceId);
              return (
                <div key={routine.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-[var(--border)]">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-300">
                    <Icon d={I.clock} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{routine.name} · {routine.time}</p>
                    <p className="truncate text-xs text-[var(--dim)]">
                      {routine.actionText}{device ? ` · ${device.name}` : ""}
                    </p>
                  </div>
                  <button type="button" aria-label={`Run routine now: ${routine.name}`}
                    onClick={() => {
                      logActivityMutation.mutate({ text: `Routine ran manually: ${routine.name}`, kind: "routine" });
                      document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
                      void runCommand(routine.actionText);
                    }}
                    className="shrink-0 rounded-full bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/15">
                    Run now
                  </button>
                  <button type="button" aria-label={routine.enabled ? `Turn off routine ${routine.name}` : `Turn on routine ${routine.name}`}
                    onClick={() => toggleRoutineMutation.mutate({ id: routine.id, enabled: !routine.enabled })}
                    className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold transition ${
                      routine.enabled ? "bg-emerald-400 text-slate-900" : "bg-white/10 text-[var(--dim)]"}`}>
                    {routine.enabled ? "ON" : "OFF"}
                  </button>
                  <button type="button" aria-label={`Delete routine ${routine.name}`}
                    onClick={() => deleteRoutineMutation.mutate(routine.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] transition hover:bg-red-500/15 hover:text-red-300">
                    <Icon d={I.trash} size={16} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Agent chat */}
          <h3 className="mt-10 text-lg font-extrabold">Agent se baat karo</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Agent aapke devices, plans, routines aur reminders dekhkar jawab deta hai — aapki chuni hui language me.
          </p>
          <div className="mt-3 overflow-hidden rounded-3xl border border-amber-400/30 bg-[var(--surface)]">
            <div className="max-h-[320px] space-y-3 overflow-y-auto p-4">
              {agentTurns.map((turn) => (
                <div key={turn.id} className={turn.role === "user" ? "flex justify-end" : "flex items-start gap-2"}>
                  {turn.role === "sky" ? <PeakMark size={26} /> : null}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    turn.role === "user"
                      ? "rounded-br-sm bg-amber-400 font-medium text-slate-900"
                      : "rounded-bl-sm bg-white/5 text-[var(--text)]"}`}>
                    <p>{turn.text}</p>
                  </div>
                </div>
              ))}
              {agentThinking ? (
                <div className="flex items-center gap-2 text-sm text-[var(--dim)]">
                  <PeakMark size={26} /> Agent soch raha hai…
                </div>
              ) : null}
            </div>
            <form className="flex items-center gap-2 border-t border-[var(--border)] bg-[#071633] p-3"
              onSubmit={(e) => {
                e.preventDefault();
                const text = agentInput.trim();
                setAgentInput("");
                void askAgent(text);
              }}>
              <label className="sr-only" htmlFor="agent-input">Message the AI agent</label>
              <input {...FIELDS.agentChat.message} id="agent-input" value={agentInput}
                onChange={(e) => setAgentInput(e.target.value)}
                placeholder="Agent ko bolo… e.g. 'Mere devices ka status batao'"
                className="h-12 min-w-0 flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-amber-400" />
              <button type="submit" aria-label="Send message to agent"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-900 shadow-lg transition hover:brightness-110">
                <Icon d={I.send} size={20} />
              </button>
            </form>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {AGENT_CHIPS.map((chip) => (
              <button key={chip} type="button" aria-label={`Ask agent: ${chip}`}
                onClick={() => void askAgent(chip)}
                className="rounded-full bg-white/5 px-3.5 py-2 text-xs font-semibold text-amber-100 ring-1 ring-[var(--border)] transition hover:bg-white/10">
                {chip}
              </button>
            ))}
          </div>

          {/* Activity log */}
          <div className="mt-10 flex items-center gap-3">
            <h3 className="text-lg font-extrabold">Agent activity log</h3>
            {activity.length > 0 ? (
              <button type="button" aria-label="Clear activity log"
                onClick={() => clearActivityMutation.mutate()}
                className="ml-auto rounded-full bg-white/5 px-4 py-2 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)] transition hover:bg-white/10">
                Clear log
              </button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2">
            {activity.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
                Abhi koi activity nahi hai. Device add karo, plan banao ya routine chalao — sab yahan log hoga.
              </p>
            ) : null}
            {activity.slice(0, 15).map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-2.5 ring-1 ring-[var(--border)]">
                <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">
                  {entry.kind}
                </span>
                <p className="min-w-0 flex-1 truncate text-sm">{entry.text}</p>
                <span className="shrink-0 text-xs text-[var(--dim)]">
                  {new Date(entry.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- PERMISSIONS CENTRE ---------- */}
        <section id="permissions" className="scroll-mt-6 pt-14">
          <h2 className="text-2xl font-extrabold">Permissions Centre</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            Permission allow karo, phir bas voice bolo — sab open hoga: WhatsApp, YouTube,
            Instagram, Maps, call, search, sab kuch. Mac, iPhone, Android aur Web — har jagah.
          </p>

          <div className="mt-4 space-y-2">
            {([
              ["microphone", I.mic, "Microphone", "Voice commands ke liye sabse zaroori — bina iske SkyVoice sun nahi sakta.", allowMic],
              ["camera", I.camera, "Camera", "'Camera kholo' bolkar photo lene ke liye.", allowCamera],
              ["geolocation", "M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "Location", "Paas ki jagah, rasta aur mausam sahi dikhane ke liye.", allowLocation],
              ["notifications", I.bell, "Notifications", "Reminder aur routine time par alert ke liye.", allowNotifications],
            ] as const).map(([key, icon, label, desc, action]) => {
              const status = permStatus[key] ?? "unknown";
              return (
                <div key={key} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-[var(--border)]">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    status === "granted" ? "bg-emerald-400/15 text-emerald-300" : "bg-sky-500/15 text-sky-300"}`}>
                    <Icon d={icon} size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">
                      {label}{" "}
                      <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                        status === "granted"
                          ? "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40"
                          : status === "denied"
                            ? "bg-red-500/15 text-red-300 ring-red-400/40"
                            : "bg-amber-400/15 text-amber-200 ring-amber-400/40"}`}>
                        {status === "granted" ? "Allowed ✓" : status === "denied" ? "Blocked" : status === "unsupported" ? "Not supported" : "Not allowed yet"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{desc}</p>
                  </div>
                  <button type="button" aria-label={`Allow ${label}`}
                    onClick={() => void action()}
                    className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                      status === "granted"
                        ? "bg-white/10 text-white hover:bg-white/15"
                        : "bg-emerald-400 text-slate-900 hover:brightness-110"}`}>
                    {status === "granted" ? "Test" : "Allow"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" aria-label="Refresh permission status"
              onClick={() => void refreshPermissions()}
              className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15">
              <Icon d={I.refresh} size={16} /> Status refresh karo
            </button>
            <button type="button" aria-label={wakeOn ? "Turn off wake phrase" : "Turn on wake phrase and just speak"}
              onClick={toggleWake}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                wakeOn ? "bg-amber-400 text-slate-900" : "bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110"}`}>
              <Icon d={I.volume} size={16} />
              {wakeOn ? `Wake phrase ON — bolo “${settings.wakePhrase}, WhatsApp kholo”` : `Bas bolo mode: wake phrase “${settings.wakePhrase}” ON karo`}
            </button>
            <button type="button" aria-label="Tap to talk now"
              onClick={() => (listening && !wakeOn ? stopListening() : void startListening(false))}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-white transition ${
                listening ? "listening-ring bg-amber-500" : "bg-gradient-to-br from-sky-400 to-blue-600 hover:brightness-110"}`}>
              <Icon d={I.mic} size={16} /> {listening ? "Sun raha hu… bolo" : "Abhi bolo"}
            </button>
          </div>

          {cameraPreview ? (
            <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--border)]">
              <video ref={previewVideoRef} autoPlay playsInline muted
                aria-label="Camera preview" className="max-h-64 w-full bg-black object-cover" />
              <div className="flex items-center gap-3 bg-[#071633] px-4 py-2.5">
                <p className="flex-1 text-xs text-emerald-200">Camera chal raha hai ✓ Ye sirf preview hai, kuch record nahi ho raha.</p>
                <button type="button" aria-label="Stop camera preview" onClick={stopCameraPreview}
                  className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white">Band karo</button>
              </div>
            </div>
          ) : null}

          {myLocation ? (
            <p className="mt-3 rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100 ring-1 ring-emerald-400/30">
              Aapki location mili: {myLocation.lat.toFixed(4)}, {myLocation.lon.toFixed(4)} ·{" "}
              <a className="font-bold underline" target="_blank" rel="noreferrer"
                href={`https://www.google.com/maps/search/${myLocation.lat},${myLocation.lon}`}>
                Maps par dekho ↗
              </a>
            </p>
          ) : null}

          <h3 className="mt-8 text-lg font-extrabold">Bolke sab open karo</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Mic allow karke bas bolo “WhatsApp kholo” — ya neeche tap karke test karo. Ye sab
            voice se khulta hai:
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {(["whatsapp", "youtube", "instagram", "gmail", "maps", "spotify", "telegram", "github",
              "amazon", "netflix", "facebook", "linkedin", "chatgpt", "drive", "calendar", "photos"] as AppIconName[]).map((key) => {
              const app = APPS[key];
              if (!app) return null;
              return (
                <button key={key} type="button" aria-label={`Voice open test: ${app.label} kholo`}
                  onClick={() => void runCommand(`${key} kholo`)}
                  className="flex flex-col items-center gap-1.5 rounded-3xl bg-white/[0.04] px-1 py-3 ring-1 ring-[var(--border)] transition hover:bg-white/10 active:scale-95">
                  <AppIcon name={key} size={46} />
                  <span className="w-full truncate text-center text-[10px] font-semibold leading-tight text-sky-100">{app.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[var(--dim)]">Tap karke test karo, ya mic dabakar bolo — “WhatsApp kholo”.</p>

          <h3 className="mt-8 text-lg font-extrabold">Har platform par permission kaise dein</h3>
          <div className="mt-3 space-y-2">
            {PERMISSION_GUIDES.map((guide) => (
              <details key={guide.platform} className="rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-[var(--border)]">
                <summary className="flex cursor-pointer items-center gap-2.5 text-sm font-extrabold">
                  <PlatformIcon platform={guide.icon} size={28} /> {guide.platform} — permission steps
                </summary>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--dim)]">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </details>
            ))}
          </div>

          <div className="mt-4 rounded-2xl bg-amber-400/10 p-4 text-sm leading-relaxed text-amber-100 ring-1 ring-amber-400/40">
            <p className="font-bold">Sach ye hai (honest limits)</p>
            <p className="mt-1">
              Permission milne par SkyVoice is device par bolne se apps/sites khol sakta hai,
              search, call/message ke links, reminders, plans aur routines chala sakta hai.
              Lekin koi bhi web app dusre device ko bina wahan SkyVoice khole full-control
              nahi kar sakta, aur phone ki system settings khud nahi badal sakta — isliye
              upar wale steps ek baar har device par karne padenge. Wake phrase tabhi sunta
              hai jab SkyVoice page open ho. Mac par Voice Control, iPhone par Siri aur
              Android par Google Assistant system-level kaam karte hain; SkyVoice agent unke
              saath milkar aapke plans aur tasks manage karta hai.
            </p>
          </div>
        </section>

        {/* ---------- LIVE DEMO ---------- */}
        <section id="demo" className="scroll-mt-6 pt-14">
          <h2 className="text-2xl font-extrabold">See it being used</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            SkyVoice floats over whatever you're doing. You speak — it reads the page and acts.
          </p>
          <div className="mt-5">
            <LiveDemo />
          </div>
        </section>

        {/* ---------- LISTS ---------- */}
        <section className="pt-14">
          <h2 className="text-2xl font-extrabold">Your reminders, notes & tasks</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">Create by voice — “Reminder banao kal 5 baje gym” — or add here. Everything is saved.</p>
          <div className="mt-4 flex gap-2">
            {([
              ["reminder", I.bell, "Reminders"],
              ["note", I.note, "Notes"],
              ["task", I.task, "Tasks"],
            ] as const).map(([kind, icon, label]) => (
              <button key={kind} type="button" aria-label={`Show ${label}`}
                onClick={() => setListTab(kind)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-bold transition sm:gap-2 sm:px-4 sm:text-sm ${
                  listTab === kind ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-white/5 text-[var(--dim)] hover:bg-white/10"}`}>
                <Icon d={icon} size={16} /> {label}
                <span className="rounded-full bg-black/20 px-1.5 text-xs">{items.filter((i) => i.kind === kind && !i.done).length}</span>
              </button>
            ))}
          </div>

          <form className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newItemText.trim()) {
                setNotice("Write the text first, then add it.");
                return;
              }
              addItemMutation.mutate({
                kind: listTab,
                text: newItemText.trim(),
                dueAt: newItemDue ? new Date(newItemDue).toISOString() : null,
              });
              setNewItemText("");
              setNewItemDue("");
            }}>
            <label className="sr-only" htmlFor="new-item">New {listTab} text</label>
            <input {...FIELDS.addItem.text} id="new-item" value={newItemText} onChange={(e) => setNewItemText(e.target.value)}
              placeholder={listTab === "reminder" ? "e.g. Go to the gym" : listTab === "note" ? "e.g. Wi-Fi password…" : "e.g. Update portfolio"}
              className="h-11 min-w-[200px] flex-1 rounded-full bg-white/5 px-4 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
            {listTab !== "note" ? (
              <>
                <label className="sr-only" htmlFor="new-item-due">Due date and time</label>
                <input id="new-item-due" type="datetime-local" value={newItemDue}
                  onChange={(e) => setNewItemDue(e.target.value)}
                  className="h-11 rounded-full bg-white/5 px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
              </>
            ) : null}
            <button type="submit" aria-label={`Add ${listTab}`}
              className="flex h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] transition hover:brightness-110">
              <Icon d={I.plus} size={16} /> Add
            </button>
          </form>

          <div className="mt-3 space-y-2">
            {state.isPending ? <p className="text-sm text-[var(--dim)]">Loading…</p> : null}
            {!state.isPending && tabItems.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
                No {listTab}s yet. Say “{listTab === "reminder" ? "Reminder banao kal 5 baje gym" : listTab === "note" ? "Note karo: kal ka plan" : "Task add karo: portfolio update"}” or add one above.
              </p>
            ) : null}
            {tabItems.map((item) => (
              <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-[var(--border)]">
                <button type="button" aria-label={item.done ? `Mark "${item.text}" not done` : `Mark "${item.text}" done`}
                  onClick={() => toggleMutation.mutate({ id: item.id, done: !item.done })}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-2 transition ${
                    item.done ? "bg-emerald-400 text-slate-900 ring-emerald-400" : "text-transparent ring-[var(--border)] hover:ring-sky-400"}`}>
                  <Icon d={I.check} size={15} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-semibold ${item.done ? "text-[var(--dim)] line-through" : ""}`}>{item.text}</p>
                  {item.dueAt ? (
                    <p className="text-xs text-sky-300">
                      {new Date(item.dueAt).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                    </p>
                  ) : null}
                </div>
                <button type="button" aria-label={`Delete "${item.text}"`}
                  onClick={() => deleteMutation.mutate(item.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] transition hover:bg-red-500/15 hover:text-red-300">
                  <Icon d={I.trash} size={17} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- HISTORY ---------- */}
        <section className="pt-14">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-extrabold">Command history</h2>
            {history.length > 0 ? (
              <button type="button" aria-label="Clear command history"
                onClick={() => clearHistoryMutation.mutate()}
                className="ml-auto rounded-full bg-white/5 px-4 py-2 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)] transition hover:bg-white/10">
                Clear all
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[var(--dim)]">Every command is saved — tap one to run it again.</p>
          <div className="mt-4 space-y-2">
            {history.length === 0 ? (
              <p className="rounded-2xl bg-white/[0.03] p-4 text-sm text-[var(--dim)] ring-1 ring-[var(--border)]">
                No commands yet. Try your first one — “WhatsApp kholo”.
              </p>
            ) : null}
            {history.slice(0, 15).map((h) => (
              <button key={h.id} type="button" aria-label={`Run again: ${h.text}`}
                onClick={() => {
                  document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
                  void runCommand(h.text);
                }}
                className="flex w-full items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-3 text-left ring-1 ring-[var(--border)] transition hover:bg-white/[0.06]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-300">
                  <Icon d={I.refresh} size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{h.text}</span>
                  <span className="block truncate text-xs text-[var(--dim)]">{h.reply}</span>
                </span>
                <span className="shrink-0 text-xs text-[var(--dim)]">
                  {new Date(h.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* ---------- SETUP / DOWNLOAD ---------- */}
        <section id="setup" className="scroll-mt-6 pt-14">
          <h2 className="text-2xl font-extrabold">Get SkyVoice on your device</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            SkyVoice is a web app — it runs in your browser on every platform, so there is no
            .dmg or .exe installer to download. Install it like an app in one step:
          </p>
          <div className="mt-4 overflow-hidden rounded-3xl border border-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#071633] text-sky-100">
                  <th className="px-4 py-3 font-bold">Device</th>
                  <th className="px-4 py-3 font-bold">How to get it</th>
                  <th className="hidden px-4 py-3 font-bold sm:table-cell">First launch</th>
                </tr>
              </thead>
              <tbody>
                {([
                  ["mac", "macOS", "Open in Safari or Chrome, then install", "Safari: File → Add to Dock. Chrome: Install icon in address bar."],
                  ["windows", "Windows", "Open in Edge or Chrome, then install", "Edge: ⋯ → Apps → Install this site as an app."],
                  ["linux", "Linux", "Open in Chrome or Chromium", "Click the Install app icon in the address bar."],
                  ["iphone", "iPhone / iPad", "Open in Safari → Share → Add to Home Screen", "Allow Microphone in Website Settings so voice works."],
                  ["android", "Android", "Open in Chrome → ⋮ → Add to Home screen", "Allow microphone when SkyVoice asks."],
                ] as [PlatformIconName, string, string, string][]).map(([icon, device, how, first], i) => (
                  <tr key={device} className={i % 2 ? "bg-white/[0.02]" : "bg-[var(--surface)]"}>
                    <td className="px-4 py-3 font-bold">
                      <span className="flex items-center gap-2.5">
                        <PlatformIcon platform={icon} size={32} /> {device}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sky-100">{how}</td>
                    <td className="hidden px-4 py-3 text-[var(--dim)] sm:table-cell">{first}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" aria-label="Download setup guide"
              onClick={downloadGuide}
              className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--on-accent)] shadow-lg transition hover:brightness-110">
              <Icon d={I.download} size={17} /> Download setup guide
            </button>
            {isOwner ? (
              <button type="button" aria-label="Download source code ZIP"
                onClick={() => void downloadSource()}
                className="flex items-center gap-2 rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15">
                <Icon d={I.download} size={17} /> Download source code (ZIP)
              </button>
            ) : (
              <p className="flex items-center text-sm text-[var(--dim)]">Source code download is available to the owner.</p>
            )}
          </div>
        </section>

        {/* ---------- SETTINGS ---------- */}
        <section className="pt-14">
          <h2 className="text-2xl font-extrabold">Settings</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">Language, wake phrase, voice and look — set up your way.</p>
          <div className="mt-4 space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <p id="setting-language-label" className="text-sm font-bold">
                Listening &amp; reply language — {LANGUAGES.length} options, sari languages
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {POPULAR_LANGUAGES.map((code) => {
                  const opt = languageOption(code);
                  const active = settings.language === code;
                  return (
                    <button key={code} type="button" aria-label={`Language ${opt.label}`}
                      aria-pressed={active}
                      onClick={() => setSettings((s) => ({ ...s, language: code, voiceName: "" }))}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${active ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-white/5 text-white ring-1 ring-[var(--border)] hover:bg-white/10"}`}>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="relative mt-3">
                <button type="button" id="setting-language" aria-haspopup="listbox" aria-expanded={langOpen}
                  aria-labelledby="setting-language-label"
                  aria-label={`Listening language: ${languageOption(settings.language).label}. Tap to change, all languages`}
                  onClick={() => { setLangOpen((o) => !o); setLangQuery(""); }}
                  className="flex h-12 w-full items-center justify-between gap-3 rounded-xl bg-[#071633] px-4 text-left text-sm font-bold text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
                  <span className="min-w-0 truncate">
                    {languageOption(settings.language).label}
                    <span className="ml-2 font-medium text-[var(--dim)]">{languageOption(settings.language).native}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--dim)]">
                    {settings.language === "auto" || settings.language === "hinglish" ? speechCodeFor(settings.language) : settings.language} ▾
                  </span>
                </button>
                {langOpen ? (
                  <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl bg-[#071633] shadow-2xl ring-1 ring-[var(--border)]">
                    <div className="p-2.5">
                      <label className="sr-only" htmlFor="language-search">Search language</label>
                      <input id="language-search" value={langQuery} autoFocus
                        onChange={(e) => setLangQuery(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Escape") setLangOpen(false); }}
                        placeholder="Search language — Tamil, العربية, Español, Hindi…"
                        className="h-11 w-full rounded-xl bg-white/5 px-3 text-sm text-white placeholder:text-[var(--dim)] ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
                    </div>
                    <div role="listbox" aria-label="All languages" className="max-h-80 overflow-y-auto pb-2">
                      {LANGUAGES.filter((l) => {
                        const q = langQuery.trim().toLowerCase();
                        return !q || l.label.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase().includes(q);
                      }).map((l) => {
                        const active = settings.language === l.code;
                        return (
                          <button key={l.code} type="button" role="option" aria-selected={active}
                            aria-label={`Choose language ${l.label}`}
                            onClick={() => {
                              setSettings((s) => ({ ...s, language: l.code, voiceName: "" }));
                              setLangOpen(false);
                              setLangQuery("");
                            }}
                            className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ${active ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "text-white hover:bg-white/10"}`}>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">{l.label}</span>
                              <span className={`block truncate text-xs ${active ? "" : "text-[var(--dim)]"}`}>{l.native} · {l.group}</span>
                            </span>
                            <span className={`shrink-0 text-xs ${active ? "" : "text-[var(--dim)]"}`}>{l.code}</span>
                            {active ? <Icon d={I.check} size={16} /> : null}
                          </button>
                        );
                      })}
                      {LANGUAGES.every((l) => {
                        const q = langQuery.trim().toLowerCase();
                        return q && !l.label.toLowerCase().includes(q) && !l.native.toLowerCase().includes(q) && !l.code.toLowerCase().includes(q);
                      }) ? (
                        <p className="px-4 py-3 text-sm text-[var(--dim)]">Koi language nahi mili — dusra naam try karo.</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                Auto detect: mic device ki language me sunta hai, aur jo language likhoge/bologe jawab wahi me milega — dusri language bolni hai toh woh language yahan chuno. Hinglish ke liye
                Hinglish chuno — “WhatsApp kholo” sahi samjhega. Mic aur bolne wali voice har
                language ke liye device/browser par depend karti hai; typing se har language chalti hai.
                Language badalte hi reply voice usi language ki auto-match ho jati hai — phir Save settings dabao.
              </p>
            </div>
            <div>
              <label htmlFor="setting-wake" className="text-sm font-bold">Wake phrase</label>
              <input {...FIELDS.saveSettings.wakePhrase} id="setting-wake" value={settings.wakePhrase}
                onChange={(e) => setSettings((s) => ({ ...s, wakePhrase: e.target.value }))}
                placeholder="hey sky"
                className="mt-2 h-11 w-full rounded-xl bg-[#071633] px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400" />
              <p className="mt-1 text-xs text-[var(--dim)]">Turn the wake phrase on, say it, then give your command. Keep this page open.</p>
            </div>
            <div>
              <label htmlFor="setting-voice" className="text-sm font-bold">Reply voice</label>
              <select id="setting-voice" value={settings.voiceName}
                onChange={(e) => setSettings((s) => ({ ...s, voiceName: e.target.value }))}
                className="mt-2 h-11 w-full rounded-xl bg-[#071633] px-3 text-sm text-white ring-1 ring-[var(--border)] outline-none focus:ring-sky-400">
                <option value="">Auto — best voice for {languageOption(settings.language).label}</option>
                {[...voices]
                  .sort((a, b) => {
                    const prefix = speechCodeFor(settings.language).split("-")[0]?.toLowerCase() ?? "";
                    const rank = (v: SpeechSynthesisVoice) => (v.lang.toLowerCase().startsWith(prefix) ? 0 : 1);
                    return rank(a) - rank(b) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name);
                  })
                  .map((v) => {
                    const prefix = speechCodeFor(settings.language).split("-")[0]?.toLowerCase() ?? "";
                    const matches = v.lang.toLowerCase().startsWith(prefix);
                    return (
                      <option key={`${v.name}-${v.lang}`} value={v.name}>
                        {matches ? "✓ " : ""}{v.name} ({v.lang}){matches ? " — recommended" : ""}
                      </option>
                    );
                  })}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold">
                <input type="checkbox" checked={settings.speakReplies}
                  onChange={(e) => setSettings((s) => ({ ...s, speakReplies: e.target.checked }))}
                  className="h-5 w-5 accent-sky-400" />
                Speak replies aloud
              </label>
              <div className="flex items-center gap-3">
                <label htmlFor="setting-rate" className="text-sm font-bold">Speed</label>
                <input id="setting-rate" type="range" min={0.6} max={1.6} step={0.1} value={settings.rate}
                  onChange={(e) => setSettings((s) => ({ ...s, rate: Number(e.target.value) }))}
                  className="w-32 accent-sky-400" />
                <span className="text-sm text-[var(--dim)]">{settings.rate.toFixed(1)}x</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold">Accent colour</p>
              <div className="mt-2 flex gap-2.5">
                {Object.entries(ACCENTS).map(([name, color]) => (
                  <button key={name} type="button" aria-label={`Accent colour ${name}`}
                    onClick={() => setSettings((s) => ({ ...s, accent: name }))}
                    className={`h-10 w-10 rounded-full transition ${settings.accent === name ? "ring-4 ring-white/70 scale-110" : "ring-1 ring-white/25"}`}
                    style={{ background: color }} />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-label="Save settings"
                disabled={saveSettingsMutation.isPending || settings.wakePhrase.trim().length < 2}
                onClick={() => saveSettingsMutation.mutate({ ...settings, wakePhrase: settings.wakePhrase.trim().toLowerCase() })}
                className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--on-accent)] shadow-lg transition hover:brightness-110 disabled:opacity-50">
                {saveSettingsMutation.isPending ? "Saving…" : "Save settings"}
              </button>
              <button type="button" aria-label="Test the reply voice"
                onClick={() => speak(
                  LANGUAGE_GREETINGS[settings.language] ??
                  (settings.language === "auto"
                    ? LANGUAGE_GREETINGS[detectTextLanguage(navigator.language)] ?? "Hello! I am SkyVoice, built by SUHEL ANSARI. Tell me, what should I do?"
                    : "Hello! I am SkyVoice, built by SUHEL ANSARI. Tell me, what should I do?"),
                )}
                className="flex items-center gap-2 rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15">
                <Icon d={I.volume} size={17} /> Test voice
              </button>
            </div>
          </div>
        </section>

        <footer className="relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-b from-[#0a2150] to-[#050d22] px-6 pb-24 pt-10 text-center ring-1 ring-[var(--border)]">
          <div className="relative z-10 flex flex-col items-center">
            <PeakMark size={46} />
            <p className="mt-3 text-2xl font-extrabold text-white">SkyVoice</p>
            <p className="mt-1 text-sm text-sky-100">Your computer, by voice</p>
            <p className="mt-3 text-xs font-semibold tracking-wide text-[var(--dim)]">
              BUILT BY <span className="text-white">SUHEL ANSARI</span>
            </p>
          </div>
          <Mountains className="absolute bottom-0 left-0 h-24 w-full" />
        </footer>
      </main>
    </div>
  );
}
