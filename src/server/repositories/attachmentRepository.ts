import "server-only";
import { execute, select, selectOne, type Db } from "@/server/db/pool";
import type { Attachment } from "@/types/portal";

type Row = { id: number; office_id: string; action_point_id: string; file_name: string; mime_type: string; size_bytes: number; stored_name: string; uploaded_by: string; uploaded_at: string };
const map = (r: Row): Attachment => ({ id: r.id, actionPoint: r.action_point_id, name: r.file_name, mime: r.mime_type, size: r.size_bytes, by: r.uploaded_by, at: r.uploaded_at });

export const attachmentRepository = {
  async list(office: string, dept?: string): Promise<Attachment[]> {
    return (await select<Row>(`SELECT f.* FROM tbl_attachments f JOIN tbl_action_points a ON a.id = f.action_point_id WHERE f.office_id = ? ${dept ? "AND a.dept_id = ?" : ""} ORDER BY f.id DESC`, dept ? [office, dept] : [office])).map(map);
  },
  async find(id: number) {
    const r = await selectOne<Row & { dept_id: string }>("SELECT f.*, a.dept_id FROM tbl_attachments f JOIN tbl_action_points a ON a.id = f.action_point_id WHERE f.id = ?", [id]);
    return r && { ...map(r), officeId: r.office_id, dept: r.dept_id, storedName: r.stored_name };
  },
  async count(actionPoint: string) {
    return Number((await selectOne<{ n: number }>("SELECT COUNT(*) AS n FROM tbl_attachments WHERE action_point_id = ?", [actionPoint]))?.n ?? 0);
  },
  async totalBytes() {
    return Number((await selectOne<{ n: number | null }>("SELECT SUM(size_bytes) AS n FROM tbl_attachments"))?.n ?? 0);
  },
  async add(f: { office: string; actionPoint: string; name: string; mime: string; size: number; sha256: string; storedName: string; by: string; at: string }, db: Db) {
    return (await execute("INSERT INTO tbl_attachments (office_id, action_point_id, file_name, mime_type, size_bytes, sha256, stored_name, uploaded_by, uploaded_at) VALUES (?)", [[f.office, f.actionPoint, f.name, f.mime, f.size, f.sha256, f.storedName, f.by, f.at]], db)).insertId;
  },
};
