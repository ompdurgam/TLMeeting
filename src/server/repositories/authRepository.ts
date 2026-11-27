import "server-only";
import { execute, select, selectOne, type Db } from "@/server/db/pool";
import type { Role } from "@/types/domain";

export type Assignment = { id: number; role: Role; officeId: string; dept: string | null };
type Account = { parichay: string; name: string; designation: string; active: boolean; passwordHash: string | null; mustChange: boolean; failed: number; locked: boolean };
type Session = { parichay: string; name: string; designation: string; mustChange: boolean; assignment: Assignment | null };

export const authRepository = {
  async account(parichay: string): Promise<Account | null> {
    const r = await selectOne<{ parichay: string; name: string; designation: string; active: number; password_hash: string | null; must_change_password: number; failed_attempts: number; locked: number }>(
      "SELECT parichay, name, designation, active, password_hash, must_change_password, failed_attempts, (locked_until IS NOT NULL AND locked_until > UTC_TIMESTAMP()) AS locked FROM portal_users WHERE parichay = ?",
      [parichay],
    );
    return r && { parichay: r.parichay, name: r.name, designation: r.designation, active: !!r.active, passwordHash: r.password_hash, mustChange: !!r.must_change_password, failed: r.failed_attempts, locked: !!r.locked };
  },
  async assignments(parichay: string): Promise<Assignment[]> {
    return select("SELECT id, role, office_id AS officeId, dept_id AS dept FROM user_assignments WHERE parichay = ? ORDER BY id", [parichay]);
  },
  async failed(parichay: string, maxAttempts: number, lockMinutes: number) {
    await execute("UPDATE portal_users SET failed_attempts = failed_attempts + 1 WHERE parichay = ?", [parichay]);
    await execute("UPDATE portal_users SET locked_until = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), failed_attempts = 0 WHERE parichay = ? AND failed_attempts >= ?", [lockMinutes, parichay, maxAttempts]);
  },
  async signedIn(parichay: string) {
    await execute("UPDATE portal_users SET failed_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP(), last_sign_in = DATE_FORMAT(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 330 MINUTE), '%d-%m-%Y, %H:%i') WHERE parichay = ?", [parichay]);
  },
  async setPassword(parichay: string, hash: string, mustChange: boolean, db?: Db) {
    await execute("UPDATE portal_users SET password_hash = ?, must_change_password = ?, failed_attempts = 0, locked_until = NULL WHERE parichay = ?", [hash, mustChange, parichay], db);
  },

  async attemptsFrom(ip: string) {
    const r = await selectOne<{ n: number }>("SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND happened_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)", [ip]);
    return Number(r?.n ?? 0);
  },
  async noteAttempt(ip: string) {
    await execute("INSERT INTO login_attempts (ip, happened_at) VALUES (?, UTC_TIMESTAMP())", [ip]);
    await execute("DELETE FROM login_attempts WHERE happened_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)");
  },

  async createSession(s: { tokenHash: string; parichay: string; assignmentId: number | null; hours: number; ip: string; agent: string }) {
    await execute("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()");
    await execute("INSERT INTO sessions (token_hash, parichay, assignment_id, created_at, last_seen, expires_at, ip, user_agent) VALUES (?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR), ?, ?)", [s.tokenHash, s.parichay, s.assignmentId, s.hours, s.ip, s.agent]);
  },
  /** A live session of an active account. Being used keeps it alive, up to its fixed end. */
  async session(tokenHash: string, idleMinutes: number): Promise<Session | null> {
    const r = await selectOne<{ parichay: string; name: string; designation: string; must_change_password: number; aid: number | null; role: Role | null; office_id: string | null; dept_id: string | null; stale: number }>(
      `SELECT u.parichay, u.name, u.designation, u.must_change_password, a.id AS aid, a.role, a.office_id, a.dept_id, (s.last_seen < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 SECOND)) AS stale
       FROM sessions s JOIN portal_users u ON u.parichay = s.parichay LEFT JOIN user_assignments a ON a.id = s.assignment_id
       WHERE s.token_hash = ? AND u.active = TRUE AND s.expires_at > UTC_TIMESTAMP() AND s.last_seen > DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)`,
      [tokenHash, idleMinutes],
    );
    if (!r) return null;
    if (r.stale) await execute("UPDATE sessions SET last_seen = UTC_TIMESTAMP() WHERE token_hash = ?", [tokenHash]);
    return { parichay: r.parichay, name: r.name, designation: r.designation, mustChange: !!r.must_change_password, assignment: r.aid ? { id: r.aid, role: r.role!, officeId: r.office_id!, dept: r.dept_id } : null };
  },
  async setAssignment(tokenHash: string, assignmentId: number) {
    await execute("UPDATE sessions SET assignment_id = ? WHERE token_hash = ?", [assignmentId, tokenHash]);
  },
  async deleteSession(tokenHash: string) {
    await execute("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);
  },
  async deleteSessions(parichay: string, exceptHash: string | null, db?: Db) {
    await execute("DELETE FROM sessions WHERE parichay = ? AND token_hash <> ?", [parichay, exceptHash ?? ""], db);
  },

  async createUser(u: { parichay: string; name: string; designation: string; roleLabel: string; email: string | null; scope: string | null; dept: string | null; hash: string }, a: { role: Role; officeId: string; dept: string | null }, db: Db) {
    await execute(
      "INSERT INTO portal_users SET ?",
      [{ parichay: u.parichay, name: u.name, designation: u.designation, role: u.roleLabel, email: u.email, scope: u.scope, dept_id: u.dept, last_sign_in: "Never", active: true, password_hash: u.hash, must_change_password: true, sort_order: 1000 }],
      db,
    );
    await execute("INSERT INTO user_assignments (parichay, role, office_id, dept_id) VALUES (?)", [[u.parichay, a.role, a.officeId, a.dept]], db);
  },
};
