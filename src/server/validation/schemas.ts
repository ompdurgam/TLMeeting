import { z } from "zod";
import { LEVELS } from "@/types/portal";

/** What each API accepts. Anything not listed is refused. */
const dmy = z.string().regex(/^\d{2}-\d{2}-\d{4}$/, "Use DD-MM-YYYY");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const id = z.string().regex(/^[A-Za-z0-9-]{1,30}$/);
const text = (max: number) => z.string().trim().min(1).max(max);
export const credentials = z.object({ id: text(160), password: z.string().min(1).max(128) });
export const workplaceChoice = z.object({ id: z.number().int().positive() });
export const passwordChange = z.object({ current: z.string().min(1).max(128), next: z.string().min(1).max(128) });
const reportable = z.enum(["Not Started", "In Progress", "Completed", "No Further Action Required"]);

export const actionPointChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), status: z.enum(["In Progress", "Completed", "No Further Action Required"]), remark: text(2000) }),
  z.object({ action: z.literal("close") }),
  z.object({ action: z.literal("reopen") }),
  z.object({ action: z.literal("escalate") }),
  z.object({ action: z.literal("comment"), text: text(2000) }),
]);
export type ActionPointChange = z.infer<typeof actionPointChange>;

export const bulkChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("deadline"), ids: z.array(id).min(1).max(200), deadline: dmy }),
  z.object({ action: z.literal("reassign"), ids: z.array(id).min(1).max(200), officer: text(120) }),
  z.object({ action: z.literal("close"), ids: z.array(id).min(1).max(200) }),
]);
export type BulkChange = z.infer<typeof bulkChange>;

const itemUpdate = z.object({ status: reportable, remark: z.string().trim().max(2000) });
export const itemSave = itemUpdate.extend({ mode: z.enum(["draft", "save"]) });
export const submitUpdates = z.object({ items: z.array(itemUpdate.extend({ id })).min(1).max(100), via: z.enum(["Portal", "Mobile"]) });

export const extensionCreate = z.object({ actionPoint: id, requested: dmy, reason: text(120), explanation: z.string().trim().max(2000).default("") });
export const extensionDecision = z.object({ state: z.enum(["Approved", "Rejected"]), deadline: dmy.optional() });

export const meetingCreate = z.object({
  title: text(200),
  date: isoDate,
  vcLink: z.union([z.literal(""), z.string().url().max(300).startsWith("https://")]).default(""),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  chair: text(120),
  venue: text(120),
  hybrid: z.boolean(),
  departmentIds: z.array(id).min(1).max(100),
  agenda: z.array(z.object({ title: text(255), dept: id, minutes: z.number().int().min(1).max(240), source: z.enum(["Auto", "AI", "Manual"]) })).min(1).max(100),
});
export type MeetingCreate = z.infer<typeof meetingCreate>;
export const agendaUpdate = meetingCreate.pick({ departmentIds: true, agenda: true });
export type AgendaUpdate = z.infer<typeof agendaUpdate>;

export const meetingReschedule = z.object({
  date: isoDate,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  venue: text(120).optional(),
  reason: z.string().trim().max(300).optional(),
});
export type MeetingReschedule = z.infer<typeof meetingReschedule>;

/** The action points already in the draft, so the AI suggests only what is missing */
export const planSuggest = z.object({ existing: z.array(z.string().max(1000)).max(100).default([]) });
export const draftSave = z.object({
  paragraphs: z.array(z.object({ id, section: text(255), text: text(5000), state: z.enum(["pending", "accepted", "rejected"]) })).max(100),
  rows: z
    // ts and confidence are kept only when a row is first saved: an AI suggestion keeps its source line and its confidence
    .array(z.object({ id, action: text(1000), dept: z.union([id, z.literal("")]), officer: z.string().max(120), deadline: z.union([isoDate, z.literal("")]), priority: z.enum(["Normal", "High", "Urgent"]), verified: z.boolean(), ts: z.string().regex(/^\d{2}:\d{2}:\d{2}$/).optional(), confidence: z.enum(["High", "Medium", "Low"]).optional() }))
    .max(300),
});
export type DraftSave = z.infer<typeof draftSave>;
export const proceedingsStep = z.discriminatedUnion("step", [z.object({ step: z.literal("sign"), password: z.string().max(128).default("") }), z.object({ step: z.literal("issue") }), z.object({ step: z.literal("return"), note: text(2000) })]);
export type ProceedingsStep = z.infer<typeof proceedingsStep>;
export const comment = z.object({ text: text(2000) });

export const liveChange = z.object({ item: z.number().int().min(1).max(500).optional(), captured: z.number().int().min(0).max(5000).optional(), confidential: z.boolean().optional() }).refine((v) => Object.keys(v).length > 0, "Nothing to change");
export const liveNote = z.object({ item: z.number().int().min(1), label: text(40), text: text(255) });

export const savedView = z.object({ view: z.string().max(20), q: z.string().max(200), dept: z.string().max(120), status: z.string().max(40), priority: z.string().max(40), source: z.string().max(40), range: z.string().max(40), meeting: z.string().max(40), officer: z.string().max(120) });
export const ask = z.object({ question: text(500) });
export const translateTexts = z.object({ texts: z.array(z.string().min(1).max(600)).min(1).max(40) });

const parichayId = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9.]{2,59}$/, "Small letters, numbers and dots");
const mobileField = z.string().trim().regex(/^[0-9+\-\s]{7,20}$/, "Enter a valid mobile number").or(z.literal("")).default("");
const officePerson = z.object({ parichay: parichayId, name: text(120), designation: text(120), email: z.string().trim().email().max(160).or(z.literal("")).default(""), mobile: mobileField });
export const chairAuthorise = z.object({
  officer: text(120),
  designation: text(120),
  level: z.enum(LEVELS as [string, ...string[]]),
  jurisdiction: text(160),
  reportsTo: text(120),
  chairUser: officePerson.optional(),
  sectionUser: officePerson.optional(),
});
export const userPatch = z.object({ active: z.boolean() });
export const templateSave = z.object({ body: text(1024) });
export const limitsSave = z.object({ limits: z.array(z.object({ source: text(60), days: z.number().int().min(1).max(3650) })).min(1).max(50) });
export const liveDetect = z.object({ upTo: z.number().int().min(1).max(5000) });
// About 5 MB of audio
export const voiceClip = z.object({ mimeType: z.enum(["audio/webm", "audio/ogg", "audio/m4a", "audio/mpeg", "audio/wav"]), data: z.string().min(100).max(7_000_000).regex(/^[A-Za-z0-9+/]+=*$/) });

export const aiSettings = z.object({ enabled: z.boolean(), vocabulary: z.array(text(60)).max(500) });

const speakerId = z.union([z.literal(""), z.literal("chair"), id]);
const clock = z.string().regex(/^\d{2}:\d{2}:\d{2}$/);
export const liveStart = z.object({ no: z.number().int().min(1), confirmed: z.boolean().default(false) });
export const liveItem = z.object({ title: text(255), dept: id, after: z.number().int().min(0).max(500) });
export const liveLine = z.object({ at: clock, speaker: speakerId, text: text(2000) });
export const liveClip = voiceClip.extend({ at: clock, speaker: speakerId });
export const liveAccept = z.object({ kind: z.enum(["Decision", "Action Point", "Instruction"]), text: text(2000), dept: id.optional(), officer: z.string().max(120).optional(), deadline: z.string().max(60).optional(), parsed: dmy.optional(), confidence: z.enum(["High", "Medium", "Low"]), atLine: z.number().int().min(0).max(100000) });
export const remind = z.object({ departments: z.array(id).max(100).optional(), actionPoints: z.array(id).max(200).optional(), text: text(500).optional() }).refine((v) => (v.departments?.length ?? 0) + (v.actionPoints?.length ?? 0) > 0, "Choose who to remind");
export const userCreate = z.object({
  parichay: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9.]{2,59}$/, "Small letters, numbers and dots"),
  name: text(120),
  designation: text(120),
  email: z.union([z.literal(""), z.string().email().max(160)]).default(""),
  mobile: mobileField,
  role: z.enum(["chair", "section", "dept", "admin"]),
  officeId: z.string().regex(/^[a-z0-9-]{2,20}$/),
  dept: z.string().max(30).optional(),
});
export const departmentEdit = z.object({
  name: text(120),
  nameHi: z.string().trim().max(160).default(""),
  short: text(60),
  hod: text(120),
  nodal: z.string().trim().max(120).default(""),
  email: z.union([z.literal(""), z.string().trim().email().max(160)]).default(""),
  mobile: mobileField,
  username: z.union([z.literal(""), parichayId]).optional(),
});
export const escalationRules = z.object({ rules: z.array(z.object({ name: text(60), when: z.number().int().min(0).max(365), channels: z.array(z.string().max(12)).max(6) })).length(4) });
