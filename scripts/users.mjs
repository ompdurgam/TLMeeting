// Accounts from the command line.
//   node scripts/users.mjs uat                     a temporary password for every sample account, written to uat-accounts.txt
//   node scripts/users.mjs admin <id> <name>       the first administrator of a new installation
//   node scripts/users.mjs office-logins <office id> [prefix]   a login for each participant of an office, to office-accounts-<prefix>.txt
import { randomBytes, scryptSync } from "node:crypto";
import { writeFileSync } from "node:fs";
import { checkMark, connect, notProduction, run } from "./db/connection.mjs";

// The same format as src/server/auth/password.ts
const hash = (password) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(password.normalize("NFKC"), salt, 64, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("base64")}`;
};
const password = () => {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const body = Array.from(randomBytes(14), (b) => letters[b % letters.length]).join("");
  return `${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10)}7`;
};

run(async () => {
  const [command, id, ...name] = process.argv.slice(2);
  const db = await connect();
  await checkMark(db);
  if (command === "uat") {
    await notProduction(db, "Giving every account a temporary password");
    const [users] = await db.query("SELECT u.parichay, u.name, u.designation, GROUP_CONCAT(CONCAT(a.role, ' @ ', a.office_id) SEPARATOR ', ') AS places FROM master_portal_users u JOIN master_user_assignments a ON a.parichay = u.parichay WHERE u.active = TRUE GROUP BY u.parichay, u.name, u.designation ORDER BY u.sort_order");
    const lines = [];
    for (const u of users) {
      const p = password();
      await db.query("UPDATE master_portal_users SET password_hash = ?, must_change_password = TRUE, failed_attempts = 0, locked_until = NULL WHERE parichay = ?", [hash(p), u.parichay]);
      await db.query("DELETE FROM tbl_sessions WHERE parichay = ?", [u.parichay]);
      lines.push(`${u.parichay.padEnd(16)} ${p.padEnd(20)} ${u.designation} (${u.places})`);
    }
    writeFileSync("uat-accounts.txt", `Temporary passwords. Each must be changed at first sign-in. Delete this file when they have been handed out.\n\n${lines.join("\n")}\n`, { mode: 0o600 });
    console.log(`✓ ${users.length} accounts. Passwords are in uat-accounts.txt (not committed).`);
  } else if (command === "admin" && /^[a-z0-9.]{3,60}$/.test(id ?? "") && name.length) {
    const p = password();
    await db.query("INSERT INTO master_portal_users (parichay, name, designation, role, last_sign_in, active, sort_order, password_hash, must_change_password) VALUES (?, ?, 'Administrator', 'Admin', 'Never', TRUE, 0, ?, TRUE)", [id, name.join(" "), hash(p)]);
    const [[office]] = await db.query("SELECT id FROM master_offices ORDER BY sort_order LIMIT 1");
    if (!office) throw new Error("Create an office first: npm run office:create");
    await db.query("INSERT INTO master_user_assignments (parichay, role, office_id) VALUES (?, 'admin', ?)", [id, office.id]);
    console.log(`✓ ${id}\n  Temporary password (shown once): ${p}`);
  } else if (command === "seed-admin") {
    const p = password();
    const [[office]] = await db.query("SELECT id FROM master_offices ORDER BY sort_order LIMIT 1");
    if (!office) throw new Error("Create an office first: npm run office:create");
    await db.query(
      "INSERT INTO master_portal_users (parichay, name, designation, role, last_sign_in, active, sort_order, password_hash, must_change_password) VALUES ('om.cmit', 'Om', 'CMIT Fellow', 'Admin', 'Never', TRUE, 0, ?, TRUE) ON DUPLICATE KEY UPDATE active = TRUE, password_hash = VALUES(password_hash), must_change_password = TRUE, failed_attempts = 0, locked_until = NULL",
      [hash(p)],
    );
    await db.query("DELETE FROM master_user_assignments WHERE parichay = 'om.cmit' AND role = 'admin'");
    await db.query("INSERT INTO master_user_assignments (parichay, role, office_id) VALUES ('om.cmit', 'admin', ?)", [office.id]);
    await db.query("DELETE FROM tbl_sessions WHERE parichay = 'om.cmit'");
    console.log(`✓ Admin seeded: om.cmit\n  Temporary password: ${p}`);
  } else if (command === "office-logins" && id) {
    // A department login for every participant of the office that has none yet. Usernames are <prefix>.<participant>,
    // e.g. prd.mgnrega; the prefix is the second argument, else the one the office's own accounts use, else its code.
    const [[office]] = await db.query("SELECT id, code FROM master_offices WHERE id = ?", [id]);
    if (!office) throw new Error(`There is no office "${id}".`);
    const [[own]] = await db.query("SELECT parichay FROM master_user_assignments WHERE office_id = ? AND role IN ('section', 'chair') ORDER BY role = 'section' DESC LIMIT 1", [id]);
    const prefix = (name[0] ?? own?.parichay.split(".")[0] ?? office.code).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!/^[a-z][a-z0-9]{1,20}$/.test(prefix)) throw new Error("Give a prefix of small letters and numbers, e.g. prd");
    const [depts] = await db.query(
      "SELECT d.id, d.name, d.short_name AS short, d.hod, d.nodal_officer AS nodal, d.email, d.mobile FROM master_departments d WHERE d.office_id = ? AND NOT EXISTS (SELECT 1 FROM master_user_assignments a WHERE a.office_id = d.office_id AND a.dept_id = d.id AND a.role = 'dept') ORDER BY d.sort_order",
      [id],
    );
    const [taken] = await db.query("SELECT parichay FROM master_portal_users");
    const used = new Set(taken.map((t) => t.parichay));
    const lines = [];
    await db.beginTransaction();
    try {
      for (const d of depts) {
        const part = (d.id.startsWith(id) ? d.id.slice(id.length) : d.short).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30) || "dept";
        let user = `${prefix}.${part}`;
        for (let n = 2; used.has(user); n++) user = `${prefix}.${part}${n}`;
        used.add(user);
        const p = password();
        await db.query("INSERT INTO master_portal_users SET ?", [{ parichay: user, name: d.nodal || d.hod, designation: d.hod, role: "Department Officer", email: d.email, mobile: d.mobile, scope: null, dept_id: d.id, last_sign_in: "Never", active: true, password_hash: hash(p), must_change_password: true, sort_order: 1000 }]);
        await db.query("INSERT INTO master_user_assignments (parichay, role, office_id, dept_id) VALUES (?)", [[user, "dept", id, d.id]]);
        lines.push(`${user.padEnd(22)} ${p.padEnd(20)} ${d.hod}, ${d.name}`);
      }
      await db.commit();
    } catch (e) {
      await db.rollback();
      throw e;
    }
    if (!lines.length) console.log("Every participant of this office already has a login.");
    else {
      const file = `office-accounts-${prefix}.txt`;
      writeFileSync(file, `Department logins for ${id}. Temporary passwords: each must be changed at first sign-in. Delete this file when they have been handed out.\n\n${lines.join("\n")}\n`, { mode: 0o600 });
      console.log(`✓ ${lines.length} logins. Usernames and passwords are in ${file} (not committed).`);
    }
  } else throw new Error("Use: users.mjs uat | users.mjs seed-admin | users.mjs admin <id> <full name> | users.mjs office-logins <office id> [prefix]");
  await db.end();
});
