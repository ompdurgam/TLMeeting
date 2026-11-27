import Link from "next/link";
import { Emblem } from "@/components/layout/Shell";
import s from "@/components/ui/status.module.css";

export default function NotFound() {
  return (
    <main className={s.page}>
      <Emblem size={56} />
      <span className={s.code}>404</span>
      <h1 className="h1">Page not found</h1>
      <p className="body-l muted">The page may have moved, or the link is incomplete. Check the address or go back to your dashboard.</p>
      <div className="row g8 wrap" style={{ justifyContent: "center" }}>
        <Link href="/" className={s.primary}>
          Go to dashboard
        </Link>
        <Link href="/archive" className={s.secondary}>
          Search the archive
        </Link>
      </div>
    </main>
  );
}
