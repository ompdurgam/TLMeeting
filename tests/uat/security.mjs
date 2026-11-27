// Sign-in, access and upload checks against a running portal. Uses the temporary passwords in uat-accounts.txt and changes them.
// Run only against a test installation: it creates records.
import fs from "node:fs";
export const B = process.env.UAT_URL ?? "http://localhost:3000";
// These checks create records and change passwords: never against real ones
const target = (await (await fetch(`${B}/api/v1/health`)).json()).data?.environment;
if (!["uat", "development"].includes(target)) throw Error(`${B} is ${target ?? "not answering"}. Run these only against a test portal.`);
let f = 0;
export const ok = (n, c, x = "") => { if (!c) f++; console.log(c ? "ok  " : "FAIL", n, c ? "" : String(JSON.stringify(x)).slice(0, 200)); };
export const fails = () => f;
export const PW = "Uat-Secure-Pass-2026";
export const temp = Object.fromEntries(fs.readFileSync("uat-accounts.txt", "utf8").split("\n").map((l) => l.match(/^([a-z.]+)\s+(\S+-\S+)\s/)).filter(Boolean).map((m) => [m[1], m[2]]));
export class S {
  jar = "";
  async call(m, p, b, h = {}) {
    const fd = b instanceof FormData;
    const r = await fetch(B + p, { method: m, redirect: "manual", headers: { ...(b && !fd ? { "content-type": "application/json" } : {}), ...(m !== "GET" ? { origin: B } : {}), cookie: this.jar, ...h }, body: b ? (fd ? b : JSON.stringify(b)) : undefined });
    for (const c of r.headers.getSetCookie()) { this.flags = c.replace(/=[^;]*/, "=…"); this.jar = c.split(";")[0]; }
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch {}
    return { s: r.status, j, t, h: r.headers, loc: r.headers.get("location") ?? "" };
  }
  api(m, p, b, h) { return this.call(m, "/api/v1" + p, b, h); }
  async in(id, role, place) {
    let r = await this.api("POST", "/auth/login", { id, password: PW });
    if (r.s !== 200) r = await this.api("POST", "/auth/login", { id, password: temp[id] });
    if (r.s !== 200) throw Error(id + " " + r.s + r.t);
    if (r.j.data.mustChange) { const c = await this.api("POST", "/auth/password", { current: temp[id], next: PW }); if (c.s !== 200) throw Error(id + c.t); }
    const w = r.j.data.workplaces;
    if (w.length > 1) await this.api("POST", "/auth/workplace", { id: (w.find((x) => x.role === role) ?? w[0]).id });
    return r.j.data;
  }
}
export const S1 = async (id, role) => { const s = new S(); await s.in(id, role); return s; };
export const form = (bytes, name, type) => { const x = new FormData(); x.append("file", new Blob([bytes], { type }), name); return x; };
if (process.argv[1].endsWith("security.mjs")) {
  const anon = new S(); let r;
  r = await anon.call("GET", "/chair"); ok("page without sign-in goes to login", r.s === 307 && r.loc.endsWith("/login"), [r.s, r.loc]);
  r = await anon.api("GET", "/portal"); ok("api 401", r.s === 401);
  r = await anon.call("GET", "/chair?as=chair&office=cs", null, { "x-role": "chair", "x-office": "cs", cookie: "tl-role=admin; tl_session=" + "a".repeat(43) }); ok("forged session goes to login", (r.s === 307 && /login/.test(r.loc)) , [r.s, r.loc]);
  r = await anon.call("GET", "/api/v1/portal", null, { "x-path": "/account", "x-middleware-subrequest": "src/middleware:src/middleware:src/middleware:src/middleware:src/middleware", cookie: "" }); ok("header tricks 401", r.s === 401, r.s);
  r = await anon.api("GET", "/health"); ok("health", r.s === 200);
  r = await anon.call("GET", "/login"); ok("login page with nonce CSP", r.s === 200 && /nonce-/.test(r.h.get("content-security-policy")));
  r = await anon.api("POST", "/auth/login", { id: "nobody", password: "x" }); const a = r.j.error.message;
  const ids = Object.keys(temp); console.log(ids.join(" "));
  r = await anon.api("POST", "/auth/login", { id: ids[0], password: "wrong" }); ok("same message wrong id/password", r.j.error.message === a && r.s === 401);
  r = await anon.api("POST", "/auth/login", { id: ids[0], password: PW }, { origin: "http://evil.example" }); ok("foreign origin refused", r.s === 403);
  const first = new S(); r = await first.api("POST", "/auth/login", { id: "akumar.rev", password: temp["akumar.rev"] });
  if (r.s === 200) {
    console.log("flags", first.flags); ok("two workplaces", r.j.data.workplaces.length === 2);
    r = await first.api("POST", "/auth/workplace", { id: 1 }); console.log("wp1", r.s);
    r = await first.api("POST", "/auth/workplace", { id: 99999 }); ok("foreign workplace refused", r.s === 403, r.s);
    const me = (await first.api("POST", "/auth/login", { id: "akumar.rev", password: temp["akumar.rev"] })).j.data;
    await first.api("POST", "/auth/workplace", { id: me.workplaces[0].id });
    r = await first.call("GET", me.workplaces[0].home); ok("temp password forces account page", r.s === 307 && /account/.test(r.loc), [r.s, r.loc]);
    r = await first.api("POST", "/auth/password", { current: temp["akumar.rev"], next: "short" }); ok("weak password refused", r.s >= 400 && r.s < 500, r.s);
  }
  const dept = await S1("akumar.rev", "dept"); let d0 = await dept.api("GET", "/portal"); if (d0.s !== 200) console.log(d0.s, d0.t.slice(0,300)); let d = d0.j.data;
  ok("dept sees own dept only", d.actionPoints.every((x) => x.dept === d.dept) && d.actionPoints.length > 0, d.actionPoints.length);
  ok("dept notes scoped", d.notes.every((n) => !n.dept || n.dept === d.dept));
  r = await dept.call("GET", "/chair"); ok("dept at /chair denied", /denied/.test(r.loc), [r.s, r.loc]);
  for (const [m, p, b] of [["POST", "/messages/remind", { departments: ["rev"] }], ["POST", "/live/end", {}], ["POST", "/admin/users", {}], ["PUT", "/escalation-rules", {}], ["POST", "/live/lines", {}], ["POST", "/demo/reset", {}]]) { r = await dept.api(m, p, b); ok("dept refused " + p, [403, 404, 405].includes(r.s), r.s); }
  const it = d.actionPoints.find((x) => x.stage !== "Closed");
  r = await dept.api("POST", `/action-points/${it.id}/attachments`, form("%PDF-1.4 hello", "../../रिपोर्ट<x>.pdf", "application/pdf")); ok("upload pdf", r.s === 200, r.t); const fid = r.j?.data?.id;
  r = await dept.api("POST", `/action-points/${it.id}/attachments`, form("<script>alert(1)</script>", "a.pdf", "application/pdf")); ok("fake pdf refused", r.s >= 400 && r.s < 500, r.s);
  r = await dept.api("POST", `/action-points/${it.id}/attachments`, form(Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(9 * 1024 * 1024)]), "big.pdf", "application/pdf")); ok("too big refused", r.s >= 400 && r.s < 500, r.s);
  r = await dept.api("POST", `/action-points/${it.id}/attachments`, form(Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(7 * 1024 * 1024)]), "mid.pdf")); ok("7 MB accepted", r.s === 200, r.t);
  r = await dept.api("GET", "/attachments/" + fid); ok("download headers", r.s === 200 && /^attachment/.test(r.h.get("content-disposition")) && r.h.get("x-content-type-options") === "nosniff", r.s); console.log(decodeURIComponent(r.h.get("content-disposition") ?? ""));
  d = (await dept.api("GET", "/portal")).j.data; ok("listed", d.attachments.some((x) => x.id === fid));
  const acct = {};
  for (const id of ids) { try { const s = new S(); const x = await s.in(id, "section"); for (const w of x.workplaces) { acct[w.role + " " + w.level] ??= id; } if (id === "hjoshi.rev") { r = await s.api("GET", "/attachments/" + fid); ok("other office cannot download", r.s === 404 || r.s === 403, r.s); r = await s.api("POST", `/action-points/${it.id}/attachments`, form("%PDF-1.4", "a.pdf")); ok("other office cannot upload", [403, 404].includes(r.s), r.s); } } catch (e) { console.log("no sign-in", e.message); } }
  console.log(acct); 
  // Hardening
  r = await dept.api("POST", "/voice/transcribe", { mimeType: "audio/webm", data: "A".repeat(11 * 1024 * 1024) }); ok("huge body refused", r.s === 413, r.s);
  r = await dept.api("PUT", "/department-items/" + it.id, { status: "x" }); ok("error shape", r.s === 400 && r.j.error.code === "INVALID_INPUT" && !!r.j.error.requestId && r.h.get("x-request-id") === r.j.error.requestId, r.t);
  r = await anon.call("GET", "/login"); for (const h of ["x-content-type-options", "x-frame-options", "referrer-policy", "strict-transport-security", "permissions-policy"]) ok("header " + h, !!r.h.get(h)); ok("no server banner", !r.h.get("x-powered-by"));
  r = await dept.api("GET", "/admin"); ok("dept cannot read admin", r.s === 403, r.s);
  ok("reset not offered to officers", d.canReset === false);
  r = await dept.call("GET", "/no-such-page"); ok("404 page", r.s === 404 || /not found/i.test(r.t), r.s);
  // sign out, session killed
  const jar = dept.jar; await dept.api("POST", "/auth/logout"); dept.jar = jar; r = await dept.api("GET", "/portal"); ok("signed-out cookie is dead", r.s === 401, r.s);
  // lockout
  let last; for (let i = 0; i < 6; i++) last = await anon.api("POST", "/auth/login", { id: "hjoshi.rev", password: "bad" + i });
  ok("lockout", last.s === 423, last.s);
  console.log("fails", f);
}
