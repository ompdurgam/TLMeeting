"use client";

import { useRef, useState } from "react";
import { Eye, FileText, ImageIcon, Upload } from "@/components/icons";
import Button from "@/components/ui/Button";
import { upload } from "@/lib/apiClient";
import { useChange, usePortal } from "@/providers/PortalProvider";
import { useToast } from "@/providers/ToastProvider";
import s from "./records.module.css";

const ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Files kept as proof against one action point, with upload. */
export default function Attachments({ actionPoint, readOnly, camera }: { actionPoint: string; readOnly?: boolean; camera?: boolean }) {
  const { attachments, uploadMaxMb } = usePortal();
  const run = useChange();
  const toast = useToast();
  const picker = useRef<HTMLInputElement>(null);
  const shot = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const files = attachments.filter((f) => f.actionPoint === actionPoint);

  const send = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    let sent = 0;
    for (const file of Array.from(list)) {
      if (file.size > uploadMaxMb * 1024 * 1024) toast(`Files can be up to ${uploadMaxMb} MB.`, "error");
      else if (await run(() => upload(`/action-points/${actionPoint}/attachments`, file))) sent++;
    }
    setBusy(false);
    if (picker.current) picker.current.value = "";
    if (shot.current) shot.current.value = "";
    if (sent) toast(sent === 1 ? "File uploaded" : `${sent} files uploaded`);
  };

  return (
    <div
      className={s.files}
      onDragOver={(e) => !readOnly && e.preventDefault()}
      onDrop={(e) => {
        if (readOnly) return;
        e.preventDefault();
        send(e.dataTransfer.files);
      }}
    >
      {files.length === 0 ? (
        <p className="body-m muted">No files yet.</p>
      ) : (
        <ul>
          {files.map((f) => (
            <li key={f.id}>
              {f.mime === "application/pdf" ? <FileText size={20} aria-hidden /> : <ImageIcon size={20} aria-hidden />}
              <span className="stack grow" style={{ minWidth: 0 }}>
                <a
                  href={`/api/v1/attachments/${f.id}?inline=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="body-m strong hover:underline"
                  translate="no"
                >
                  {f.name}
                </a>
                <span className="caption muted">{`${size(f.size)} · ${f.by} · ${f.at}`}</span>
              </span>
              <a
                href={`/api/v1/attachments/${f.id}?inline=1`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${f.name}`}
                title="Open"
                className={s.download}
              >
                <Eye size={18} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <>
          <input ref={picker} type="file" multiple accept={ACCEPT} hidden onChange={(e) => send(e.target.files)} aria-label="Choose files" />
          <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(e) => send(e.target.files)} aria-label="Take photo" />
          <div className="row g8 wrap">
            <Button size="s" variant="secondary" icon={Upload} loading={busy} onClick={() => picker.current?.click()}>
              Upload files
            </Button>
            {camera && (
              <Button size="s" variant="secondary" icon={ImageIcon} disabled={busy} onClick={() => shot.current?.click()}>
                Take photo
              </Button>
            )}
          </div>
          <span className="caption muted">{`PDF, JPG or PNG, up to ${uploadMaxMb} MB each. Files can also be dropped here.`}</span>
        </>
      )}
    </div>
  );
}
