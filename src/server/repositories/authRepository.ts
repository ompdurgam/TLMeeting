import "server-only";
import { execute, select, selectOne, type Db } from "@/server/db/pool";
import type { Role } from "@/types/domain";

export type Assignment = { id: number; role: Role; officeId: string; dept: string | null };
type Account = { parichay: string; name: string; designation: string; active: boolean; passwordHash: string | null; mustChange: boolean; failed: number; locked: boolean };
type Session = { parichay: string; name: string; designation: string; mustChange: boolean; assignment: Assignment | null };

const mapAccount = (r: { parichay: string; name: string; designation: string; active: number; password_hash: string | null; must_change_password: number; failed_attempts: number; locked: number }): Account => ({
  parichay: r.parichay,
  name: r.name,
  designation: r.designation,
  active: !!r.active,
  passwordHash: r.password_hash,
  mustChange: !!r.must_change_password,
  failed: r.failed_attempts,
  locked: !!r.locked,
});

const ACCOUNT_SQL = "SELECT parichay, name, designation, active, password_hash, must_change_password, failed_attempts, (locked_until IS NOT NULL AND locked_until > UTC_TIMESTAMP()) AS locked FROM master_portal_users";

const normalizeMobile = (m: string) => m.replace(/[^0-9]/g, "");

export const authRepository = {
  async account(parichay: string): Promise<Account | null> {
    const r = await selectOne<Parameters<typeof mapAccount>[0]>(`${ACCOUNT_SQL} WHERE parichay = ?`, [parichay]);
    return r && mapAccount(r);
  },
  async findByLogin(identifier: string): Promise<Account | null> {
    const trimmed = identifier.trim().toLowerCase();
    const byId = await selectOne<Parameters<typeof mapAccount>[0]>(`${ACCOUNT_SQL} WHERE LOWER(parichay) = ? LIMIT 1`, [trimmed]);
    if (byId) return mapAccount(byId);
    if (trimmed.includes("@")) {
      const byEmail = await selectOne<Parameters<typeof mapAccount>[0]>(`${ACCOUNT_SQL} WHERE email IS NOT NULL AND email <> '' AND LOWER(email) = ? LIMIT 1`, [trimmed]);
      if (byEmail) return mapAccount(byEmail);
    }
    const digits = normalizeMobile(trimmed);
    if (digits.length >= 7) {
      const tail = digits.length >= 10 ? digits.slice(-10) : digits;
      const byMobile = await selectOne<Parameters<typeof mapAccount>[0]>(
        `${ACCOUNT_SQL} WHERE mobile IS NOT NULL AND mobile <> '' AND (REPLACE(REPLACE(REPLACE(mobile, ' ', ''), '-', ''), '+', '') = ? OR RIGHT(REPLACE(REPLACE(REPLACE(mobile, ' ', ''), '-', ''), '+', ''), 10) = ?) LIMIT 1`,
        [digits, tail],
      );
      if (byMobile) return mapAccount(byMobile);
    }
    return null;
  },
  async findByContact(email?: string, mobile?: string): Promise<{ parichay: string; name: string; designation: string; email: string | null; mobile: string | null } | null> {
    const cleanEmail = email?.trim().toLowerCase() || "";
    if (cleanEmail) {
      const r = await selectOne<{ parichay: string; name: string; designation: string; email: string | null; mobile: string | null }>(
        "SELECT parichay, name, designation, email, mobile FROM master_portal_users WHERE email IS NOT NULL AND email <> '' AND LOWER(email) = ? LIMIT 1",
        [cleanEmail],
      );
      if (r) return r;
    }
    const digits = mobile ? normalizeMobile(mobile) : "";
    if (digits.length >= 7) {
      const tail = digits.length >= 10 ? digits.slice(-10) : digits;
      const r = await selectOne<{ parichay: string; name: string; designation: string; email: string | null; mobile: string | null }>(
        "SELECT parichay, name, designation, email, mobile FROM master_portal_users WHERE mobile IS NOT NULL AND mobile <> '' AND (REPLACE(REPLACE(REPLACE(mobile, ' ', ''), '-', ''), '+', '') = ? OR RIGHT(REPLACE(REPLACE(REPLACE(mobile, ' ', ''), '-', ''), '+', ''), 10) = ?) LIMIT 1",
        [digits, tail],
      );
      if (r) return r;
    }
    return null;
  },
  async ensureAssignment(parichay: string, role: Role, officeId: string, dept: string | null, db: Db) {
    const existing = await selectOne<{ id: number }>(
      "SELECT id FROM master_user_assignments WHERE parichay = ? AND role = ? AND office_id = ? AND (dept_id <=> ?) LIMIT 1",
      [parichay, role, officeId, dept],
      db,
    );
    if (!existing) {
      await execute("INSERT INTO master_user_assignments (parichay, role, office_id, dept_id) VALUES (?)", [[parichay, role, officeId, dept]], db);
    }
  },
  async assignments(parichay: string): Promise<Assignment[]> {
    return select("SELECT id, role, office_id AS officeId, dept_id AS dept FROM master_user_assignments WHERE parichay = ? ORDER BY id", [parichay]);
  },
  async failed(parichay: string, maxAttempts: number, lockMinutes: number) {
    await execute("UPDATE master_portal_users SET failed_attempts = failed_attempts + 1 WHERE parichay = ?", [parichay]);
    await execute("UPDATE master_portal_users SET locked_until = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), failed_attempts = 0 WHERE parichay = ? AND failed_attempts >= ?", [lockMinutes, parichay, maxAttempts]);
  },
  async signedIn(parichay: string) {
    await execute("UPDATE master_portal_users SET failed_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP(), last_sign_in = DATE_FORMAT(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 330 MINUTE), '%d-%m-%Y, %H:%i') WHERE parichay = ?", [parichay]);
  },
  async setPassword(parichay: string, hash: string, mustChange: boolean, db?: Db) {
    await execute("UPDATE master_portal_users SET password_hash = ?, must_change_password = ?, failed_attempts = 0, locked_until = NULL WHERE parichay = ?", [hash, mustChange, parichay], db);
  },

  async attemptsFrom(ip: string) {
    const r = await selectOne<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_login_attempts WHERE ip = ? AND happened_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)", [ip]);
    return Number(r?.n ?? 0);
  },
  async noteAttempt(ip: string) {
    await execute("INSERT INTO tbl_login_attempts (ip, happened_at) VALUES (?, UTC_TIMESTAMP())", [ip]);
    await execute("DELETE FROM tbl_login_attempts WHERE happened_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)");
  },

  async createSession(s: { tokenHash: string; parichay: string; assignmentId: number | null; hours: number; ip: string; agent: string }) {
    await execute("DELETE FROM tbl_sessions WHERE expires_at < UTC_TIMESTAMP()");
    await execute("INSERT INTO tbl_sessions (token_hash, parichay, assignment_id, created_at, last_seen, expires_at, ip, user_agent) VALUES (?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR), ?, ?)", [s.tokenHash, s.parichay, s.assignmentId, s.hours, s.ip, s.agent]);
  },
  /** A live session of an active account. Being used keeps it alive, up to its fixed end. */
  async session(tokenHash: string, idleMinutes: number): Promise<Session | null> {
    const r = await selectOne<{ parichay: string; name: string; designation: string; must_change_password: number; aid: number | null; role: Role | null; office_id: string | null; dept_id: string | null; stale: number }>(
      `SELECT u.parichay, u.name, u.designation, u.must_change_password, a.id AS aid, a.role, a.office_id, a.dept_id, (s.last_seen < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 SECOND)) AS stale
       FROM tbl_sessions s JOIN master_portal_users u ON u.parichay = s.parichay LEFT JOIN master_user_assignments a ON a.id = s.assignment_id
       WHERE s.token_hash = ? AND u.active = TRUE AND s.expires_at > UTC_TIMESTAMP() AND s.last_seen > DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)`,
      [tokenHash, idleMinutes],
    );
    if (!r) return null;
    if (r.stale) await execute("UPDATE tbl_sessions SET last_seen = UTC_TIMESTAMP() WHERE token_hash = ?", [tokenHash]);
    return { parichay: r.parichay, name: r.name, designation: r.designation, mustChange: !!r.must_change_password, assignment: r.aid ? { id: r.aid, role: r.role!, officeId: r.office_id!, dept: r.dept_id } : null };
  },
  async setAssignment(tokenHash: string, assignmentId: number) {
    await execute("UPDATE tbl_sessions SET assignment_id = ? WHERE token_hash = ?", [assignmentId, tokenHash]);
  },
  async deleteSession(tokenHash: string) {
    await execute("DELETE FROM tbl_sessions WHERE token_hash = ?", [tokenHash]);
  },
  async deleteSessions(parichay: string, exceptHash: string | null, db?: Db) {
    await execute("DELETE FROM tbl_sessions WHERE parichay = ? AND token_hash <> ?", [parichay, exceptHash ?? ""], db);
  },

  async createUser(u: { parichay: string; name: string; designation: string; roleLabel: string; email: string | null; mobile?: string | null; scope: string | null; dept: string | null; hash: string }, a: { role: Role; officeId: string; dept: string | null }, db: Db) {
    await execute(
      "INSERT INTO master_portal_users SET ?",
      [{ parichay: u.parichay, name: u.name, designation: u.designation, role: u.roleLabel, email: u.email, mobile: u.mobile ?? null, scope: u.scope, dept_id: u.dept, last_sign_in: "Never", active: true, password_hash: u.hash, must_change_password: true, sort_order: 1000 }],
      db,
    );
    await execute("INSERT INTO master_user_assignments (parichay, role, office_id, dept_id) VALUES (?)", [[u.parichay, a.role, a.officeId, a.dept]], db);
  },
};
