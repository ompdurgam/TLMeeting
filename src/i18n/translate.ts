/**
 * English → Hindi. The reviewed glossary (hi.json) is used first; anything it doesn't cover is left for Bhashini.
 * Dates, numbers, file numbers and IDs are kept as they are.
 */
import { api } from "@/lib/apiClient";

type Glossary = { exact: Record<string, string>; patterns: [string, string][] };

let exact = new Map<string, string>();
let patterns: { re: RegExp; order: number[]; hi: string }[] = [];
const memo = new Map<string, string | null>();

const glossaryReady = () => exact.size > 0;

export async function loadGlossary() {
  if (glossaryReady()) return;
  const g = (await import("./hi.json")).default as unknown as Glossary;
  exact = new Map(Object.entries(g.exact));
  patterns = g.patterns.map(([en, hi]) => {
    const order: number[] = [];
    const src = en
      .split(/(\{\d\})/)
      .map((part) => {
        const m = /^\{(\d)\}$/.exec(part);
        if (!m) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
        order.push(Number(m[1]));
        return "(.*?)";
      })
      .join("");
    return { re: new RegExp(`^${src}$`), order, hi };
  });
}

/* Officer names */
const initials: Record<string, string> = { A: "ए", B: "बी", C: "सी", D: "डी", E: "ई", F: "एफ", G: "जी", H: "एच", I: "आई", J: "जे", K: "के", L: "एल", M: "एम", N: "एन", O: "ओ", P: "पी", Q: "क्यू", R: "आर", S: "एस", T: "टी", U: "यू", V: "वी", W: "डब्ल्यू", X: "एक्स", Y: "वाई", Z: "ज़ेड" };
const surnames: Record<string, string> = { Kumar: "कुमार", Menon: "मेनन", Sharma: "शर्मा", Pillai: "पिल्लै", Devi: "देवी", Nair: "नायर", Rao: "राव", Iyer: "अय्यर", Singh: "सिंह", Das: "दास", Reddy: "रेड्डी", Patil: "पाटिल", Ghosh: "घोष", Khan: "खान", Mehta: "मेहता", Shah: "शाह", Ali: "अली", Joshi: "जोशी", Bose: "बोस", Varma: "वर्मा", Verma: "वर्मा", Sen: "सेन", Gupta: "गुप्ता", Naidu: "नायडू", Kaur: "कौर", Thomas: "थॉमस", Bhat: "भट" };
const names = (t: string) => t.replace(/\bOfficer ([A-Z])\. ([A-Z][a-z]+)/g, (all, i: string, s: string) => (surnames[s] ? `अधिकारी ${initials[i]}. ${surnames[s]}` : all));

const hasWords = (t: string) => /[A-Za-z]{2}/.test(t);
/** Codes that stay in Latin script: IDs, file numbers, times, units, links. */
const isCode = (t: string) =>
  /^(?:[A-Z]{2,5}[-/][\w/-]+|[\w.-]+@[\w.[\]-]+|[a-z]+\.[a-z]+|[\d\s:.,/+–-]*(?:AM|PM)(?:\s*·\s*)?|[a-z]+(?:\.[a-z]+)+|\{\{\w+\}\}|[\d.,\s]+(?:MB|KB|GB|TB|%|s)|[A-Z]{2,6}(?:\s?\d+)?|[SM]\d\d?b?|M\d+–M\d+|L\d|IVR|SMS|PDF|OTP|EN|HI|4G|v\d.*|tl-\S+|\S+\.(?:pdf|jpg|csv))$/.test(t) || !hasWords(t);

function find(t: string, depth: number): string | null {
  const hit = exact.get(t);
  if (hit !== undefined) return hit;
  if (/[\u0900-\u097f]/.test(t) || isCode(t)) return t;
  const withNames = names(t);
  if (withNames !== t && !hasWords(withNames.replace(/AM|PM/g, ""))) return withNames;
  if (depth > 3) return null;

  for (const p of patterns) {
    const m = p.re.exec(t);
    if (!m) continue;
    const vals: Record<number, string> = {};
    let ok = true;
    p.order.forEach((n, i) => {
      const raw = m[i + 1];
      const v = raw.trim() === "" ? raw : find(raw.trim(), depth + 1);
      if (v === null) ok = false;
      else vals[n] = raw.trim() === "" ? raw : raw.replace(raw.trim(), () => v);
    });
    if (ok) return p.hi.replace(/\{(\d)\}/g, (_, n) => vals[Number(n)] ?? "");
  }

  // "A · B · C", "A, B" and "A → B" are translated piece by piece when every piece is known
  for (const sep of [" · ", " → ", " — ", " + ", ", ", ": "]) {
    if (!t.includes(sep)) continue;
    const out = t.split(sep).map((x) => (x.trim() ? find(x.trim(), depth + 1) : x));
    if (out.every((x) => x !== null)) return out.join(sep);
  }
  // "“quoted”", "(bracketed)" and "• bullet" wrappers
  const w = /^([“"‘('·•●▶✦✓\s]+)(.+?)([”"’)'.…:!?\s]*)$/.exec(t);
  if (w && w[1]) {
    const inner = find(w[2], depth + 1);
    if (inner !== null) return w[1] + inner + w[3];
  }
  return null;
}

/** Hindi for one piece of text, or null when the glossary doesn't cover it. */
export function toHindi(text: string): string | null {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t || !hasWords(t)) return text;
  let r = memo.get(t);
  if (r === undefined) {
    r = find(t, 0);
    if (memo.size > 8000) memo.clear();
    memo.set(t, r);
  }
  if (r === null) return null;
  return /^\s/.test(text) || /\s$/.test(text) ? `${/^\s/.test(text) ? " " : ""}${r}${/\s$/.test(text) ? " " : ""}` : r;
}

/** Text to search in, so Hindi queries match English records. */
export const searchable = (text: string) => `${text} ${glossaryReady() ? (toHindi(text) ?? "") : ""}`.toLowerCase();

/* ---------- Bhashini, for what the glossary doesn't cover ---------- */
const STORE = "tl-bhashini";
let remote: Map<string, string> | null = null;
let off = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const queue = new Set<string>();
const failed = new Set<string>();

function remembered() {
  if (!remote) {
    remote = new Map();
    try {
      remote = new Map(Object.entries(JSON.parse(localStorage.getItem(STORE) || "{}")));
    } catch {
      /* nothing saved */
    }
  }
  return remote;
}

/** Earlier Bhashini result for this text, if any. */
export const fromBhashini = (t: string) => remembered().get(t);

/** Contact details never leave the portal. */
const personal = (t: string) => /@|\+91|\d{5}\s?\d{5}|\d{10}|•{2,}/.test(t);

/** Queues a text for Bhashini; `done` runs when new translations arrive. */
export function askBhashini(t: string, done: () => void) {
  if (off || /[\u0900-\u097f]/.test(t) || failed.has(t) || t.length > 600 || personal(t)) return;
  queue.add(t);
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const texts = [...queue].slice(0, 40);
    texts.forEach((x) => queue.delete(x));
    if (!texts.length || window.location.pathname === "/login") return; // the translator needs a sign-in
    try {
      const body = await api<{ configured?: boolean; texts?: string[] }>("POST", "/translate", { texts });
      if (body.configured === false) {
        off = true; // no keys on the server
        queue.clear();
        return;
      }
      const out = body.texts ?? [];
      texts.forEach((x, i) => (out[i] && out[i] !== x ? remembered().set(x, out[i]) : failed.add(x)));
      try {
        localStorage.setItem(STORE, JSON.stringify(Object.fromEntries([...remembered()].slice(-1500))));
      } catch {
        /* kept in memory only */
      }
      done();
    } catch {
      texts.forEach((x) => failed.add(x));
    }
  }, 400);
}
