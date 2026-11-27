import MuiButton from "@mui/material/Button";
import { CheckCircle2 } from "@/components/icons";
import s from "./mobile.module.css";
import { TopBar } from "./shared";

/** Shown after something was sent. */
export default function SentScreen({ title, heading, back, children }: { title: string; heading: string; back: () => void; children: React.ReactNode }) {
  return (
    <>
      <TopBar title={title} back={back} />
      <div className={s.success}>
        <span className={s.successIcon}>
          <CheckCircle2 size={48} aria-hidden />
        </span>
        <h2>{heading}</h2>
        <p className="body-m muted">{children}</p>
        <MuiButton variant="contained" className={s.primary} onClick={back}>
          Done
        </MuiButton>
      </div>
    </>
  );
}
