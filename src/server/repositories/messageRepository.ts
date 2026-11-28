import "server-only";
import { daysBetween, toDmy, toIso } from "@/lib/dates";
import { execute, select, type Db } from "@/server/db/pool";
import type { Delivery, Notification, Reminder } from "@/types/portal";

const dayOf = (on: string, today: string, time: string): Pick<Notification, "day" | "time"> => {
  const ago = daysBetween(on, today);
  return ago <= 0 ? { day: "Today", time } : ago === 1 ? { day: "Yesterday", time } : { day: "Earlier", time: on };
};

export const messageRepository = {
  async queue(office: string, m: { dept: string; channel: string; title: string; body: string; by: string }, db: Db) {
    await execute("INSERT INTO tbl_outbox (office_id, dept_id, channel, subject, body, created_by) VALUES (?)", [[office, m.dept, m.channel, m.title, m.body, m.by]], db);
  },
  async notify(office: string, n: { channel: string; dept: string; meeting: string; title: string; body: string; date: string; time: string; escalation?: boolean }, db?: Db) {
    await execute("INSERT INTO tbl_notifications (office_id, channel, title, body, dept_id, meeting_ref, sent_time, day_group, created_on, status, unread, escalation) VALUES (?)", [[office, n.channel, n.title, n.body, n.dept, n.meeting, n.time, "Today", toIso(n.date), "Delivered", true, !!n.escalation]], db);
  },
  async notifications(office: string, today: string, dept?: string): Promise<Notification[]> {
    const rows = await select<Omit<Notification, "unread" | "escalation"> & { unread: number; escalation: number; created_on: string | null }>(
      `SELECT id, channel, title, body, dept_id AS dept, meeting_ref AS meeting, sent_time AS time, day_group AS day, created_on, status, unread, escalation
       FROM tbl_notifications WHERE office_id = ? ${dept ? "AND dept_id = ?" : ""} ORDER BY created_on IS NULL, id DESC LIMIT 300`,
      dept ? [office, dept] : [office],
    );
    return rows.map(({ created_on, ...r }) => ({
      ...r,
      ...(created_on ? dayOf(toDmy(created_on), today, r.time) : {}),
      unread: !!r.unread, escalation: !!r.escalation,
    }));
  },
  /** All of the office's notifications, or one. Limited to the department for department officers. */
  async markRead(office: string, dept?: string, id?: number) {
    await execute(`UPDATE tbl_notifications SET unread = FALSE WHERE office_id = ? ${dept ? "AND dept_id = ?" : ""} ${id ? "AND id = ?" : ""}`, [office, ...(dept ? [dept] : []), ...(id ? [id] : [])]);
  },
  async setNotificationStatus(office: string, id: number, status: Delivery) {
    return (await execute("UPDATE tbl_notifications SET status = ? WHERE office_id = ? AND id = ?", [status, office, id])).affectedRows;
  },
  async reminders(office: string): Promise<Reminder[]> {
    return select("SELECT id, officer, dept_id AS dept, channel, template, sent_time AS sent, status FROM tbl_reminders WHERE office_id = ? ORDER BY id", [office]);
  },
  async setReminderStatus(office: string, id: number, status: Delivery) {
    return (await execute("UPDATE tbl_reminders SET status = ? WHERE office_id = ? AND id = ?", [status, office, id])).affectedRows;
  },
};
