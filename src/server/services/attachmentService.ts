import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { env } from "@/config/env";
import { transaction } from "@/server/db/pool";
import type { Context } from "@/server/http/context";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { attachmentRepository } from "@/server/repositories/attachmentRepository";
import { auditRepository } from "@/server/repositories/auditRepository";
import { findForContext } from "./actionPointService";
import { timestamp, today } from "./clock";

const MAX_PER_ITEM = 20;
/** What a file really is, from its first bytes. The name and the browser's claim are not trusted. */
function kindOf(b: Buffer): { mime: string; ext: string } | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  return null;
}
// Outside the public folder: files are only ever served through the check below
const folder = () => resolve(/* turbopackIgnore: true */ process.cwd(), env().UPLOAD_DIR);

export async function addAttachment(actionPoint: string, file: File | null, ctx: Context) {
  const max = env().UPLOAD_MAX_MB;
  if (!file || !file.size) throw new ValidationError("Choose a file.");
  if (file.size > max * 1024 * 1024) throw new ValidationError(`Files can be up to ${max} MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = kindOf(bytes);
  if (!kind) throw new ValidationError("Only PDF, JPG and PNG files can be uploaded.");
  const [{ date }, at] = await Promise.all([today(), timestamp()]);
  const name = `${file.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, "_").slice(0, 120) || "file"}.${kind.ext}`;
  const storedName = `${randomUUID()}.${kind.ext}`;
  if ((await attachmentRepository.count(actionPoint)) >= MAX_PER_ITEM) throw new ValidationError(`An action point can have up to ${MAX_PER_ITEM} files.`);
  return transaction(async (db) => {
    const ap = await findForContext(actionPoint, ctx, date, db);
    if (ap.stage === "Closed") throw new ForbiddenError("This action point is closed.");
    const id = await attachmentRepository.add({ office: ctx.office.id, actionPoint, name, mime: kind.mime, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), storedName, by: ctx.who, at }, db);
    await auditRepository.add(ctx.office.id, { at, who: ctx.who, what: `Proof uploaded · ${name}`, target: actionPoint }, db);
    await mkdir(folder(), { recursive: true });
    // Written last: if it fails the records are undone, so nothing points at a missing file
    await writeFile(join(folder(), storedName), bytes, { flag: "wx" }).catch(async (e) => {
      await rm(join(folder(), storedName), { force: true });
      throw e;
    });
    return { id };
  });
}

export async function openAttachment(id: number, ctx: Context) {
  const f = await attachmentRepository.find(id);
  if (!f || f.officeId !== ctx.office.id || (ctx.dept && f.dept !== ctx.dept)) throw new NotFoundError("This file was not found.");
  const bytes = await readFile(join(folder(), f.storedName)).catch(() => null);
  if (!bytes) throw new NotFoundError("This file is no longer stored.");
  return { ...f, bytes };
}
