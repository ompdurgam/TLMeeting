// The whole meeting cycle through the API, signed in as four people.  node tests/uat/lifecycle.mjs <section> <chair> <department> <admin>
import { S, S1, ok, form, fails } from "./security.mjs";
const [sec, chair, dept, admin] = process.argv.slice(2);
const A = await S1(sec, "section"), C = await S1(chair, "chair"), D = await S1(dept, "dept"), X = await S1(admin, "admin");
const P = async (s) => { const r = await s.api("GET", "/portal"); if (r.s !== 200) throw Error(r.s + r.t); return r.j.data; };
const good = (n, r) => { ok(n, r.s === 200, r.s + " " + r.t.slice(0, 250)); return r.j?.data; };
let p = await P(A); const d0 = await P(D);
console.log("office", p.office.id, "last", p.last.no, p.proceedings, "next", p.next.no, "today", p.today.date, "kpis", JSON.stringify(p.content.kpis), p.next.countdown, p.cutoffIn);
const draft = (p) => ({ paragraphs: p.paras.map(({ id, section, text, state }) => ({ id, section, text, state })), rows: p.rows.map(({ id, action, dept, officer, deadline, priority, verified }) => ({ id, action, dept: dept || p.departments[0].id, officer: officer || p.departments[0].hod, deadline: deadline || "2026-12-30", priority, verified })) });
const finish = async () => {
  p = await P(A); const n = p.actionPoints.length; const body = draft(p);
  const mine = d0.dept; const dd = p.departments.find((x) => x.id === mine);
  body.rows.push({ id: "999", action: "Added by hand in the review", dept: mine, officer: dd.hod, deadline: "2026-12-31", priority: "High", verified: true });
  body.paragraphs.push({ id: "888", section: "Other matters", text: "A paragraph added by hand.", state: "accepted" });
  good("save draft", await A.api("PUT", "/proceedings/draft", body));
  p = await P(A); ok("row added", p.rows.some((r) => r.id === "999")); ok("paragraph added", p.paras.some((r) => r.id === "888"));
  let r = await A.api("POST", "/proceedings/step", { step: "sign" }); ok("section cannot sign", r.s === 403, r.s);
  good("send", await A.api("POST", "/proceedings/send", draft(p)));
  r = await A.api("PUT", "/proceedings/draft", draft(p)); ok("cannot edit after sending", r.s === 409, r.s);
  good("chair returns", await C.api("POST", "/proceedings/step", { step: "return", note: "Check dates" }));
  good("send again", await A.api("POST", "/proceedings/send", draft(p)));
  r = await C.api("POST", "/proceedings/step", { step: "issue" }); ok("cannot issue unsigned", r.s === 409, r.s);
  r = await C.api("POST", "/proceedings/step", { step: "sign", password: "wrong" }); ok("wrong password cannot sign", r.s === 400, r.s);
  good("sign", await C.api("POST", "/proceedings/step", { step: "sign", password: process.argv[6] ?? "Uat-Secure-Pass-2026" }));
  const two = await Promise.all([C.api("POST", "/proceedings/step", { step: "issue" }), C.api("POST", "/proceedings/step", { step: "issue" })]);
  ok("issue once only", two.map((x) => x.s).sort().join() === "200,409", two.map((x) => x.s + x.t));
  const after = await P(A); ok("action points created", after.actionPoints.length === n + body.rows.length, [n, body.rows.length, after.actionPoints.length]);
  const d = await P(D); const nu = d.actionPoints.find((x) => x.title === "Added by hand in the review"); ok("department has it", !!nu); ok("department told", d.notes.some((x) => x.body.includes(nu?.id))); ok("on its update list", d.departmentItems.some((x) => x.id === nu?.id));
  return nu;
};
if (p.proceedings && p.proceedings !== "issued") {
  let r = await A.api("POST", "/live/end", {}); ok("cannot end a meeting that is not running", r.s === 409, r.s + r.t);
  await finish();
}
p = await P(A);
const day = new Date(Date.UTC(+p.today.date.slice(6), +p.today.date.slice(3, 5) - 1, +p.today.date.slice(0, 2)) + 40 * 864e5).toISOString().slice(0, 10);
good("create following meeting", await A.api("POST", "/meetings", { title: "Following meeting", date: day, time: "11:00", chair: p.office.designation, venue: p.office.venues[0], hybrid: true, vcLink: "https://vc.example.gov.in/x", departmentIds: p.departments.map((x) => x.id), agenda: [{ title: "Review", dept: p.departments[0].id, minutes: 10, source: "Manual" }] }));
let r = await A.api("POST", "/meetings", { title: "x", date: day, time: "11:00", chair: "c", venue: "v", hybrid: true, vcLink: "javascript:alert(1)", departmentIds: [p.departments[0].id], agenda: [{ title: "Review", dept: p.departments[0].id, minutes: 10, source: "Manual" }] }); ok("bad link refused", r.s === 422 || r.s === 400, r.s);
r = await A.api("POST", "/live/lines", { at: "00:00:01", speaker: "", text: "too early" }); ok("nothing is recorded before the start", r.s === 409, r.s);
r = await D.api("POST", "/live/start", { no: p.next.no, confirmed: true }); ok("department cannot start", r.s === 403, r.s);
if (p.next.date !== p.today.date) { r = await C.api("POST", "/live/start", { no: p.next.no }); ok("another day needs confirming", r.s === 409, r.s); }
const st = await Promise.all([C.api("POST", "/live/start", { no: p.next.no, confirmed: true }), A.api("POST", "/live/start", { no: p.next.no, confirmed: true })]); ok("starts once", st.map((x) => x.s).sort().join() === "200,409", st.map((x) => x.t));
p = await P(C); ok("chair sees it running", p.running?.no === p.next.no); ok("departments told", (await P(D)).notes.some((n) => n.title.startsWith("Meeting started")));
good("chair moves on", await C.api("PATCH", "/live", { item: 1 }));
if (p.agenda.length) { const n = p.agenda.length; good("chair adds an item", await C.api("POST", "/live/items", { title: "Raised today", dept: p.departments[0].id, after: 1 })); p = await P(A); ok("item added second", p.agenda.length === n + 1 && p.agenda[1].title === "Raised today", p.agenda.slice(0, 3)); }
r = await A.api("POST", "/live/start", { no: 9999, confirmed: true }); ok("unknown meeting", [404, 409].includes(r.s), r.s);
good("typed line", await A.api("POST", "/live/lines", { at: "00:01:00", speaker: d0.dept, text: "The camps will be finished by 15 December." }));
good("typed line hi", await A.api("POST", "/live/lines", { at: "00:02:00", speaker: "chair", text: "विभाग 20 दिसंबर तक रिपोर्ट दे।" }));
good("confidential on", await A.api("PATCH", "/live", { confidential: true })); r = await A.api("POST", "/live/lines", { at: "00:03:00", speaker: "chair", text: "secret" }); ok("confidential not recorded", r.s === 409, r.s); good("confidential off", await A.api("PATCH", "/live", { confidential: false }));
good("accept action", await A.api("POST", "/live/accept", { kind: "Action Point", text: "Submit the camp report", dept: d0.dept, officer: "Officer", deadline: "20 December", parsed: "20-12-2026", confidence: "High", atLine: 1 }));
r = await A.api("POST", "/live/accept", { kind: "Action Point", text: "x", dept: "nope", confidence: "High", atLine: 1 }); ok("foreign department refused", r.s === 403, r.s);
const before = p.next.no; good("chair ends meeting", await C.api("POST", "/live/end", {})); p = await P(A);
ok("moved on", p.last.no === before && p.next.no !== before, [p.last.no, p.next.no]); ok("in review", p.proceedings === "review", p.proceedings);
ok("accepted row in draft", p.rows.some((x) => x.action === "Submit the camp report"), p.rows); ok("transcript is the record", p.lines.some((l) => l.text.includes("camps")) && !p.lines.some((l) => l.text === "secret"), p.lines.length); ok("live is empty", p.transcript.length === 0); ok("join link kept", [p.next, ...p.published].some((m) => m.vcLink?.startsWith("https")));
const nu = await finish();
good("dept reports completed", await D.api("PATCH", "/action-points/" + nu.id, { action: "status", status: "Completed", remark: "Done" }));
r = await A.api("PATCH", "/action-points/" + nu.id, { action: "close" }); console.log("close without proof", r.s);
if (r.s === 200) await A.api("PATCH", "/action-points/" + nu.id, { action: "reopen" });
good("upload proof", await D.api("POST", `/action-points/${nu.id}/attachments`, form("%PDF-1.4", "proof.pdf")));
if (r.s !== 200) good("close with proof", await A.api("PATCH", "/action-points/" + nu.id, { action: "close" }));
p = await P(A); const open = p.actionPoints.find((x) => x.dept === d0.dept && x.stage !== "Closed");
good("remind", await A.api("POST", "/messages/remind", { actionPoints: [open.id], departments: [d0.dept] }));
ok("dept sees reminder", (await P(D)).notes.some((x) => x.title === "Reminder · " + open.id));
r = await A.api("POST", "/messages/remind", { departments: ["other-dept"] }); ok("remind outside refused", r.s === 403, r.s);
const free = p.actionPoints.find((x) => x.dept === d0.dept && x.stage !== "Closed" && !p.extensions.some((e) => e.state === "Pending" && JSON.stringify(e).includes(x.id)));
good("extension ask", await D.api("POST", "/extensions", { actionPoint: free.id, requested: "30-06-2027", reason: "Elections", explanation: "x" }));
const ex = (await P(C)).extensions.find((x) => x.state === "Pending" && JSON.stringify(x).includes(free.id)); ok("chair sees extension", !!ex);
if (ex) good("approve extension", await C.api("PATCH", "/extensions/" + ex.id, { state: "Approved", deadline: "30-06-2027" }));
good("rules", await A.api("PUT", "/escalation-rules", { rules: [0, 2, 5, 9].map((w, i) => ({ name: "L" + i, when: w, channels: ["Portal"] })) })); ok("rules kept", (await P(A)).escalationRules?.[3].when === 9);
// admin
const a = good("admin data", await X.api("GET", "/admin")); console.log(a && a.health, a && a.integrations.map((i) => i.name + ":" + i.connected).join(" "));
const uid = "new.officer" + Date.now() % 1e6;
const c = good("create user", await X.api("POST", "/admin/users", { parichay: uid, name: "New Officer", designation: "Nodal", email: "", role: "dept", officeId: p.office.id, dept: d0.dept }));
r = await X.api("POST", "/admin/users", { parichay: uid, name: "New Officer", designation: "Nodal", email: "", role: "dept", officeId: p.office.id, dept: d0.dept }); ok("duplicate refused", r.s === 409, r.s);
const N = new S(); good("new user signs in", await N.api("POST", "/auth/login", { id: uid, password: c.password })); r = await N.api("GET", "/portal"); console.log("portal before change", r.s);
good("sets password", await N.api("POST", "/auth/password", { current: c.password, next: "Nayi-Raat-Pass-88" })); r = await N.api("GET", "/portal"); ok("works", r.s === 200, r.s + r.t);
good("deactivate", await X.api("PATCH", "/admin/users/" + uid, { active: false })); r = await N.api("GET", "/portal"); ok("thrown out at once", r.s === 401, r.s);
r = await N.api("POST", "/auth/login", { id: uid, password: "Nayi-Raat-Pass-88" }); ok("cannot sign in", r.s === 401, r.s);
good("add department", await X.api("POST", "/admin/departments", { name: "Test Dept " + uid, nameHi: "", short: "Test", hod: "Someone", nodal: "" }));
good("ai settings", await X.api("PUT", "/admin/settings/ai", { enabled: true, vocabulary: ["Jal Jeevan"] }));
for (const [s, n, ps] of [[C, "chair", ["/chair", "/chair/brief", "/approval", "/actions", "/actions/" + open.id, "/meetings", "/meetings/m" + p.last.no, "/departments", "/archive", "/reports", "/ask", "/extensions", "/notifications", "/account", "/help"]], [A, "section", ["/section", "/live", "/review", "/meetings/new", "/actions", "/extensions", "/reports"]], [D, "dept", ["/dept", "/dept/agenda", "/dept/updates", "/m", "/actions", "/extensions", "/notifications"]], [X, "admin", ["/admin", "/admin/users", "/admin/departments", "/admin/templates", "/admin/ai", "/admin/integrations", "/admin/audit", "/admin/health"]]]) for (const path of ps) { const q = await s.call("GET", path); ok(n + " " + path, q.s === 200 && !q.t.includes("NEXT_REDIRECT"), [q.s, q.loc]); }
console.log("fails", fails());
