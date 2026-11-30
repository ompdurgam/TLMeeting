// Reads the Government of Chhattisgarh holiday calendar and stores it in master_holidays.   npm run holidays:sync
// Run it once after setup, then weekly (cron or PM2), and whenever the state publishes changes.
//
// It reads the calendar the way https://cgstate.gov.in/en/calendar does: the page hands out a session cookie and a
// form token, then POST /calendar-holidays answers one month at a time with "Govt Holidays", "Local Holidays" and
// "Optional Holidays". That is the site's own page endpoint, not a published API, so it can change without notice.
// Each year it returns replaces the stored year as a whole; if the read fails, what was stored before stays.
import { constants } from "node:crypto";
import https from "node:https";
import { checkMark, connect, run } from "./connection.mjs";

const ORIGIN = "https://cgstate.gov.in";
const PAGE = `${ORIGIN}/en/calendar`;
const ENDPOINT = `${ORIGIN}/calendar-holidays`;
const TIMEOUT_MS = 15000;
const HEADERS = { "User-Agent": "TL-Portal/1.0 (holiday calendar)", "Accept-Language": "en" };
const GROUPS = [
  ["Govt Holidays", "Govt"],
  ["Local Holidays", "Local"],
  ["Optional Holidays", "Optional"],
];

// cgstate.gov.in still uses "legacy renegotiation" in TLS, which Node's OpenSSL 3 refuses
// (ERR_SSL_UNSAFE_LEGACY_RENEGOTIATION_DISABLED). This allows that one old option, for this site only. Certificates are still checked.
const agent = new https.Agent({ secureOptions: constants.SSL_OP_LEGACY_SERVER_CONNECT, keepAlive: true });
const onStateSite = (url) => URL.canParse(url) && new URL(url).protocol === "https:" && /(^|\.)cgstate\.gov\.in$/.test(new URL(url).hostname);

function request(url, { method, headers, body }) {
  if (!onStateSite(url)) return Promise.reject(new Error("Not a cgstate.gov.in address"));
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers: { ...headers, ...(body ? { "Content-Length": Buffer.byteLength(body) } : {}) }, agent, timeout: TIMEOUT_MS }, (res) => {
      const chunks = [];
      let size = 0;
      res.on("data", (c) => {
        size += c.length;
        if (size > 2_000_000) req.destroy(new Error("State calendar reply is too large"));
        else chunks.push(c);
      });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, cookies: res.headers["set-cookie"] ?? [], text: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("State calendar did not answer in time")));
    req.on("error", reject);
    req.end(body);
  });
}

/** "25/12/2026" → "2026-12-25", or null when it is not a real date. */
function isoDate(dmy) {
  const m = String(dmy ?? "").trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) ? null : iso;
}

async function fetchHolidays() {
  const page = await request(PAGE, { method: "GET", headers: HEADERS });
  if (page.status !== 200) throw new Error(`State calendar page answered ${page.status}`);
  const token = page.text.match(/_token:\s*'([^']+)'/)?.[1] ?? page.text.match(/<meta name="csrf-token" content="([^"]+)"/)?.[1];
  if (!token) throw new Error("State calendar page has no form token. The site may have changed.");
  const cookie = page.cookies.map((c) => c.split(";")[0]).join("; ");

  const found = new Map();
  for (let month = 1; month <= 12; month++) {
    const r = await request(ENDPOINT, {
      method: "POST",
      headers: { ...HEADERS, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest", "X-CSRF-TOKEN": token, Referer: PAGE, Origin: ORIGIN, Cookie: cookie },
      body: new URLSearchParams({ _token: token, month: String(month) }).toString(),
    });
    if (r.status !== 200) throw new Error(`State calendar answered ${r.status} for month ${month}`);
    let data;
    try {
      data = JSON.parse(r.text);
    } catch {
      throw new Error(`State calendar sent something other than JSON for month ${month}`);
    }
    if (!data || typeof data !== "object") throw new Error(`State calendar sent an unexpected reply for month ${month}`);
    let n = 0;
    for (const [group, category] of GROUPS) {
      for (const h of Array.isArray(data[group]) ? data[group] : []) {
        const date = isoDate(h?.gregorian_cal_date);
        const nameHi = String(h?.holiday_name_hin ?? "").trim().slice(0, 200);
        const name = (String(h?.holiday_name_eng ?? "").trim() || nameHi).slice(0, 160);
        if (!date || !name) continue;
        const letter = String(h?.announcement_letter_url ?? "").trim();
        found.set(`${date}|${name}`, { date, name, nameHi, category, letterUrl: onStateSite(letter) ? letter.slice(0, 500) : null });
        n++;
      }
    }
    console.log(`  month ${String(month).padStart(2)}: ${n}`);
  }
  return [...found.values()].sort((a, b) => a.date.localeCompare(b.date));
}

run(async () => {
  console.log(`Reading ${PAGE}`);
  const holidays = await fetchHolidays();
  if (!holidays.length) throw new Error("The state calendar returned no holidays. Nothing was changed.");

  const db = await connect();
  await checkMark(db);
  await db.beginTransaction();
  try {
    const years = [...new Set(holidays.map((h) => h.date.slice(0, 4)))];
    for (const y of years) await db.query("DELETE FROM master_holidays WHERE holiday_date BETWEEN ? AND ?", [`${y}-01-01`, `${y}-12-31`]);
    await db.query("INSERT INTO master_holidays (holiday_date, name, name_hi, category, letter_url) VALUES ?", [holidays.map((h) => [h.date, h.name, h.nameHi, h.category, h.letterUrl])]);
    await db.commit();
    const count = (c) => holidays.filter((h) => h.category === c).length;
    console.log(`✓ master_holidays: ${holidays.length} for ${years.join(", ")} (Govt ${count("Govt")}, Local ${count("Local")}, Optional ${count("Optional")})`);
  } catch (e) {
    await db.rollback();
    throw e;
  }
  await db.end();
});
