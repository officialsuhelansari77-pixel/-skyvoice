import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import { contracts } from "@space/privileged";
import * as schema from "./schema";

const itemShape = z.object({
  id: z.number(),
  kind: z.enum(["reminder", "note", "task"]),
  text: z.string(),
  dueAt: z.string().nullable(),
  done: z.boolean(),
  createdAt: z.string(),
});

const deviceShape = z.object({
  id: z.number(),
  name: z.string(),
  platform: z.enum(["mac", "iphone", "android", "web", "windows"]),
  status: z.enum(["ready", "setup", "offline"]),
  note: z.string(),
  createdAt: z.string(),
});

const planShape = z.object({
  id: z.number(),
  title: z.string(),
  goal: z.string(),
  deviceId: z.number().nullable(),
  steps: z.array(z.object({ text: z.string(), done: z.boolean() })),
  status: z.enum(["active", "done"]),
  createdAt: z.string(),
});

const routineShape = z.object({
  id: z.number(),
  name: z.string(),
  time: z.string(),
  actionText: z.string(),
  deviceId: z.number().nullable(),
  enabled: z.boolean(),
  createdAt: z.string(),
});

const activityShape = z.object({
  id: z.number(),
  text: z.string(),
  kind: z.string(),
  createdAt: z.string(),
});

function parseSteps(raw: string): { text: string; done: boolean }[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is { text: string; done?: unknown } =>
        typeof s === "object" && s !== null && typeof (s as { text?: unknown }).text === "string")
      .map((s) => ({ text: s.text, done: s.done === true }));
  } catch {
    return [];
  }
}

const settingsShape = z.object({
  language: z.string(),
  wakePhrase: z.string(),
  voiceName: z.string(),
  rate: z.number(),
  speakReplies: z.boolean(),
  accent: z.string(),
});

function requireOwner(ctx: { viewer?: { isOwner: boolean } }) {
  if (!ctx.viewer?.isOwner) {
    throw new Error("This is the owner's personal data. Voice commands still work for guests.");
  }
}

const DEFAULT_SETTINGS = {
  language: "en-IN",
  wakePhrase: "hey sky",
  voiceName: "",
  rate: 1,
  speakReplies: true,
  accent: "cyan",
};

export const Actions = {
  getState: defineAction({
    description: "Loads SkyVoice settings, saved reminders/notes/tasks, and recent command history.",
    request: z.object({}),
    response: z.object({
      settings: settingsShape,
      items: z.array(itemShape),
      history: z.array(
        z.object({
          id: z.number(),
          text: z.string(),
          reply: z.string(),
          kind: z.string(),
          createdAt: z.string(),
        }),
      ),
      devices: z.array(deviceShape),
      plans: z.array(planShape),
      routines: z.array(routineShape),
      activity: z.array(activityShape),
      isOwner: z.boolean(),
    }),
    async handler(ctx) {
      if (!ctx.viewer?.isOwner) {
        return { settings: DEFAULT_SETTINGS, items: [], history: [], devices: [], plans: [], routines: [], activity: [], isOwner: false };
      }
      const db = ctx.db<typeof schema>();
      const [settingRows, itemRows, historyRows, deviceRows, planRows, routineRows, activityRows] = await Promise.all([
        db.select().from(schema.settings).limit(1),
        db.select().from(schema.items).orderBy(asc(schema.items.done), asc(schema.items.id)),
        db.select().from(schema.commands).orderBy(desc(schema.commands.id)).limit(60),
        db.select().from(schema.devices).orderBy(asc(schema.devices.id)),
        db.select().from(schema.plans).orderBy(desc(schema.plans.id)).limit(30),
        db.select().from(schema.routines).orderBy(asc(schema.routines.time), asc(schema.routines.id)),
        db.select().from(schema.activity).orderBy(desc(schema.activity.id)).limit(60),
      ]);
      const s = settingRows[0];
      return {
        settings: s
          ? {
              language: s.language,
              wakePhrase: s.wakePhrase,
              voiceName: s.voiceName,
              rate: s.rate,
              speakReplies: s.speakReplies === 1,
              accent: s.accent,
            }
          : DEFAULT_SETTINGS,
        items: itemRows.map((r) => ({
          id: r.id,
          kind: r.kind,
          text: r.text,
          dueAt: r.dueAt ? r.dueAt.toISOString() : null,
          done: r.done === 1,
          createdAt: r.createdAt.toISOString(),
        })),
        history: historyRows.map((r) => ({
          id: r.id,
          text: r.text,
          reply: r.reply,
          kind: r.kind,
          createdAt: r.createdAt.toISOString(),
        })),
        devices: deviceRows.map((r) => ({
          id: r.id, name: r.name, platform: r.platform, status: r.status, note: r.note,
          createdAt: r.createdAt.toISOString(),
        })),
        plans: planRows.map((r) => ({
          id: r.id, title: r.title, goal: r.goal, deviceId: r.deviceId,
          steps: parseSteps(r.steps), status: r.status, createdAt: r.createdAt.toISOString(),
        })),
        routines: routineRows.map((r) => ({
          id: r.id, name: r.name, time: r.time, actionText: r.actionText,
          deviceId: r.deviceId, enabled: r.enabled === 1, createdAt: r.createdAt.toISOString(),
        })),
        activity: activityRows.map((r) => ({
          id: r.id, text: r.text, kind: r.kind, createdAt: r.createdAt.toISOString(),
        })),
        isOwner: ctx.viewer?.isOwner ?? false,
      };
    },
  }),

  logCommand: defineAction({
    description: "Saves one voice or typed command and SkyVoice's reply to history.",
    request: z.object({
      text: z.string().trim().min(1).max(500),
      reply: z.string().trim().min(1).max(2000),
      kind: z.string().trim().min(1).max(40),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .insert(schema.commands)
        .values({ text: args.text, reply: args.reply, kind: args.kind })
        .returning({ id: schema.commands.id });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  clearHistory: defineAction({
    description: "Deletes all saved command history.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.commands);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addItem: defineAction({
    description: "Adds a reminder, note, or task, optionally with a due time.",
    request: z.object({
      kind: z.enum(["reminder", "note", "task"]),
      text: z.string().trim().min(1).max(300),
      dueAt: z.string().nullable().default(null),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const due = args.dueAt ? new Date(args.dueAt) : null;
      const [row] = await db
        .insert(schema.items)
        .values({
          kind: args.kind,
          text: args.text,
          dueAt: due && !Number.isNaN(due.getTime()) ? due : null,
        })
        .returning({ id: schema.items.id });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  toggleItem: defineAction({
    description: "Marks a reminder, note, or task done or not done.",
    request: z.object({ id: z.number().int(), done: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.items)
        .set({ done: args.done ? 1 : 0 })
        .where(eq(schema.items.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteItem: defineAction({
    description: "Deletes one reminder, note, or task.",
    request: z.object({ id: z.number().int() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.items).where(eq(schema.items.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSettings: defineAction({
    description: "Saves SkyVoice language, wake phrase, voice, speaking rate, and accent settings.",
    request: settingsShape.extend({
      wakePhrase: z.string().trim().min(2).max(40),
      rate: z.number().min(0.5).max(2),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const values = {
        id: 1,
        language: args.language,
        wakePhrase: args.wakePhrase.toLowerCase(),
        voiceName: args.voiceName,
        rate: args.rate,
        speakReplies: args.speakReplies ? 1 : 0,
        accent: args.accent,
      };
      const existing = await db.select().from(schema.settings).limit(1);
      if (existing[0]) {
        await db.update(schema.settings).set(values).where(eq(schema.settings.id, 1));
      } else {
        await db.insert(schema.settings).values(values);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  ask: defineAction({
    description: "Answers a general question or request that is not a device command, in the user's chosen or detected language (all languages).",
    request: z.object({
      question: z.string().trim().min(1).max(1000),
      language: z.string().max(300).default("Auto-detect: reply in the same language the user used."),
    }),
    response: z.object({ reply: z.string() }),
    async handler(ctx, args) {
      const result = await ctx.inference.complete(
        `You are SkyVoice, a friendly voice assistant built by SUHEL ANSARI. The user said: "${args.question}". Answer helpfully and briefly (2-4 short sentences, suitable to be read aloud). Language rule: ${args.language} If they ask who made you, say SUHEL ANSARI built you. Never claim you opened an app or did something on their device; device actions are handled separately.`,
        { schema: z.object({ reply: z.string() }) },
      );
      return { reply: result.reply };
    },
  }),

  translateReply: defineAction({
    description: "Translates a built-in SkyVoice command reply into the user's chosen or detected language.",
    request: z.object({
      text: z.string().trim().min(1).max(1000),
      language: z.string().trim().min(1).max(300),
    }),
    response: z.object({ reply: z.string() }),
    async handler(ctx, args) {
      const result = await ctx.inference.complete(
        `Translate this voice-assistant reply. Language rule: ${args.language}\n` +
        `Keep app names, people's names, numbers, times, URLs and anything in quotes exactly as they are. ` +
        `Keep it the same length and friendly tone, suitable to be read aloud. Return only the translated reply.\n\nReply: "${args.text}"`,
        { schema: z.object({ reply: z.string() }) },
      );
      return { reply: result.reply };
    },
  }),

  addDevice: defineAction({
    description: "Adds a device (Mac, iPhone, Android, Web, or Windows) for the AI agent to manage.",
    request: z.object({
      name: z.string().trim().min(1).max(60),
      platform: z.enum(["mac", "iphone", "android", "web", "windows"]),
      note: z.string().trim().max(200).default(""),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.devices)
        .values({ name: args.name, platform: args.platform, note: args.note })
        .returning({ id: schema.devices.id });
      await db.insert(schema.activity).values({ text: `Device added: ${args.name} (${args.platform})`, kind: "device" });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  updateDeviceStatus: defineAction({
    description: "Sets a device's status: ready, setup pending, or offline.",
    request: z.object({ id: z.number().int(), status: z.enum(["ready", "setup", "offline"]) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.update(schema.devices).set({ status: args.status }).where(eq(schema.devices.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteDevice: defineAction({
    description: "Removes a device from the AI agent manager.",
    request: z.object({ id: z.number().int() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.devices).where(eq(schema.devices.id, args.id)).limit(1);
      await db.delete(schema.devices).where(eq(schema.devices.id, args.id));
      if (row) {
        await db.insert(schema.activity).values({ text: `Device removed: ${row.name}`, kind: "device" });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createPlan: defineAction({
    description: "AI agent turns a goal into a saved multi-step plan, optionally for one device.",
    request: z.object({
      goal: z.string().trim().min(3).max(500),
      deviceId: z.number().int().nullable().default(null),
      language: z.string().max(300).default("Auto-detect: use the same language the user used."),
    }),
    response: z.object({ id: z.number(), title: z.string(), reply: z.string() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      let deviceLine = "No specific device — plan for whichever device the user is on.";
      if (args.deviceId) {
        const [device] = await db.select().from(schema.devices)
          .where(eq(schema.devices.id, args.deviceId)).limit(1);
        if (device) deviceLine = `Target device: ${device.name} (${device.platform}). Tailor steps to that platform.`;
      }
      const result = await ctx.inference.complete(
        `You are the SkyVoice AI Agent, built by SUHEL ANSARI. The user wants this goal done: "${args.goal}". ${deviceLine}\n` +
        `Break it into 3-7 clear, practical steps in order. Be honest about capability: SkyVoice is a web app — on the current device it can open apps/sites, search, call/message via links, set reminders/notes/tasks/timers; it cannot unrestricted-control another device, so steps for other devices should say what to open/tap there or use that platform's native voice assistant (Siri, Google Assistant, macOS Voice Control). Language rule for the title, every step and the reply: ${args.language} The reply is one short friendly sentence confirming the plan.`,
        {
          schema: z.object({
            title: z.string(),
            steps: z.array(z.string()).min(2).max(8),
            reply: z.string(),
          }),
        },
      );
      const steps = result.steps.map((text) => ({ text, done: false }));
      const [row] = await db.insert(schema.plans)
        .values({ title: result.title, goal: args.goal, deviceId: args.deviceId, steps: JSON.stringify(steps) })
        .returning({ id: schema.plans.id });
      await db.insert(schema.activity).values({ text: `Agent plan created: ${result.title} (${steps.length} steps)`, kind: "plan" });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0, title: result.title, reply: result.reply };
    },
  }),

  togglePlanStep: defineAction({
    description: "Marks one step of an agent plan done or not done.",
    request: z.object({ planId: z.number().int(), stepIndex: z.number().int().min(0), done: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [plan] = await db.select().from(schema.plans).where(eq(schema.plans.id, args.planId)).limit(1);
      if (!plan) return { ok: false };
      const steps = parseSteps(plan.steps);
      const step = steps[args.stepIndex];
      if (!step) return { ok: false };
      step.done = args.done;
      const allDone = steps.length > 0 && steps.every((s) => s.done);
      await db.update(schema.plans)
        .set({ steps: JSON.stringify(steps), status: allDone ? "done" : "active" })
        .where(eq(schema.plans.id, args.planId));
      if (allDone) {
        await db.insert(schema.activity).values({ text: `Plan completed: ${plan.title}`, kind: "plan" });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deletePlan: defineAction({
    description: "Deletes an agent plan.",
    request: z.object({ id: z.number().int() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.plans).where(eq(schema.plans.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addRoutine: defineAction({
    description: "Adds a daily routine/automation the agent runs at a set time while SkyVoice is open.",
    request: z.object({
      name: z.string().trim().min(1).max(80),
      time: z.string().regex(/^\d{2}:\d{2}$/),
      actionText: z.string().trim().min(1).max(300),
      deviceId: z.number().int().nullable().default(null),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.routines)
        .values({ name: args.name, time: args.time, actionText: args.actionText, deviceId: args.deviceId })
        .returning({ id: schema.routines.id });
      await db.insert(schema.activity).values({ text: `Routine added: ${args.name} at ${args.time}`, kind: "routine" });
      ctx.invalidateQueries();
      return { id: row?.id ?? 0 };
    },
  }),

  toggleRoutine: defineAction({
    description: "Turns a routine on or off.",
    request: z.object({ id: z.number().int(), enabled: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.update(schema.routines).set({ enabled: args.enabled ? 1 : 0 })
        .where(eq(schema.routines.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteRoutine: defineAction({
    description: "Deletes a routine.",
    request: z.object({ id: z.number().int() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.routines).where(eq(schema.routines.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  logActivity: defineAction({
    description: "Adds one entry to the agent activity log (for example, a routine that just ran).",
    request: z.object({
      text: z.string().trim().min(1).max(300),
      kind: z.string().trim().min(1).max(40).default("agent"),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.activity).values({ text: args.text, kind: args.kind });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearActivity: defineAction({
    description: "Clears the agent activity log.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.activity);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  agentChat: defineAction({
    description: "Chat with the SkyVoice AI agent about devices, plans, routines and tasks, in the user's chosen or detected language (all languages).",
    request: z.object({
      message: z.string().trim().min(1).max(1000),
      language: z.string().max(300).default("Auto-detect: reply in the same language the user used."),
    }),
    response: z.object({ reply: z.string() }),
    async handler(ctx, args) {
      let context = "The user is a guest; no personal devices or plans are visible.";
      if (ctx.viewer?.isOwner) {
        const db = ctx.db<typeof schema>();
        const [deviceRows, planRows, routineRows, itemRows] = await Promise.all([
          db.select().from(schema.devices).limit(20),
          db.select().from(schema.plans).orderBy(desc(schema.plans.id)).limit(10),
          db.select().from(schema.routines).limit(20),
          db.select().from(schema.items).limit(30),
        ]);
        const lines: string[] = [];
        lines.push(deviceRows.length
          ? `Devices: ${deviceRows.map((d) => `${d.name} (${d.platform}, ${d.status})`).join("; ")}`
          : "Devices: none added yet.");
        lines.push(planRows.length
          ? `Plans: ${planRows.map((p) => {
              const steps = parseSteps(p.steps);
              return `${p.title} [${steps.filter((s) => s.done).length}/${steps.length} steps done, ${p.status}]`;
            }).join("; ")}`
          : "Plans: none yet.");
        lines.push(routineRows.length
          ? `Routines: ${routineRows.map((r) => `${r.name} at ${r.time} (${r.enabled === 1 ? "on" : "off"}) — ${r.actionText}`).join("; ")}`
          : "Routines: none yet.");
        const open = itemRows.filter((i) => !i.done);
        lines.push(open.length
          ? `Open reminders/notes/tasks: ${open.map((i) => `${i.kind}: ${i.text}${i.dueAt ? ` (${i.dueAt.toISOString()})` : ""}`).join("; ")}`
          : "No open reminders, notes or tasks.");
        context = lines.join("\n");
      }
      const result = await ctx.inference.complete(
        `You are the SkyVoice AI Agent, built by SUHEL ANSARI. You manage the user's devices (Mac, iPhone, Android, Web), plans, routines, reminders and tasks inside SkyVoice.\n` +
        `Current state:\n${context}\n\nUser: "${args.message}"\n\n` +
        `Reply helpfully. Language rule: ${args.language} Keep it short (2-5 sentences). ` +
        `Be honest: SkyVoice is a web app; it cannot unrestricted-control another device. On the current device it opens apps/sites, searches, calls/messages via links, and manages reminders/tasks/plans/routines. For other devices, guide the user to open SkyVoice there or use the native assistant (Siri / Google Assistant / macOS Voice Control). ` +
        `If the user wants a multi-step goal done, tell them to use the "Agent plan" box (or describe the plan briefly). Never claim you already performed an action on another device.`,
        { schema: z.object({ reply: z.string() }) },
      );
      return { reply: result.reply };
    },
  }),

  downloadSource: defineAction({
    description: "Owner-only: returns SkyVoice source files so the owner can download them as a ZIP.",
    request: z.object({}),
    response: z.object({
      ok: z.boolean(),
      message: z.string(),
      files: z.array(z.object({ name: z.string(), content: z.string() })),
    }),
    privileged: [contracts.readSourceFiles],
    async handler(ctx) {
      if (!ctx.viewer?.isOwner) {
        return { ok: false, message: "Source download is available to the owner only.", files: [] };
      }
      const wanted = [
        "client/src/App.tsx",
        "client/src/app-icons.tsx",
        "client/src/theme.css",
        "client/src/api.ts",
        "client/src/main.tsx",
        "client/index.html",
        "server/src/actions.ts",
        "server/src/schema.ts",
        "drizzle/0002_skyvoice_tables.sql",
        "drizzle/0003_ai_agent_manager_tables.sql",
        "space.json",
        "package.json",
      ];
      try {
        const { files } = await ctx.executePrivileged(contracts.readSourceFiles, {
          spaceDir: ctx.spaceDir,
          files: wanted,
        });
        files.push({
          name: "skyvoice/README.md",
          content:
            "# SkyVoice\n\nYour computer, by voice. Built by SUHEL ANSARI.\n\nA voice assistant web app: tap-to-talk commands in 80+ languages (95 options) (Auto detect, Hinglish, Hindi, Urdu, Bengali, Tamil, Arabic, Spanish and more) to open apps and sites, search, call and message, set reminders, notes and tasks, run timers, and ask questions.\n\nThis ZIP contains the app source (React client + TypeScript server actions). It runs as a Muse Space; there is no separate .dmg/.exe installer — on phones use Add to Home Screen, on desktop bookmark or install the web app from the browser.\n",
        });
        return { ok: files.length > 1, message: `${files.length} files ready.`, files };
      } catch {
        return { ok: false, message: "Source files could not be read right now.", files: [] };
      }
    },
  }),
} satisfies ActionsModule;
