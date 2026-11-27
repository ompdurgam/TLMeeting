"use client";

import MuiButton from "@mui/material/Button";
import { useState } from "react";
import { Fingerprint } from "@/components/icons";
import { Emblem } from "@/components/layout/Shell";
import s from "@/features/mobile/mobile.module.css";
import { LangPicker } from "@/features/mobile/shared";

export default function LoginScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<"start" | "otp">("start");
  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className={s.login}>
      <div className={s.loginHero}>
        <Emblem size={64} />
        <span className={s.loginTitle}>TL Meeting</span>
        <span className={s.loginSub}>Government of [State] · Department Officer</span>
      </div>
      <div className={s.loginBody}>
        {step === "start" ? (
          <>
            <MuiButton variant="contained" className={s.primary} onClick={onDone}>
              <Fingerprint size={20} aria-hidden /> Sign in with Parichay
            </MuiButton>
            <div className={s.or}>
              <span>or</span>
            </div>
            <label className={s.field}>
              <span>Registered mobile number</span>
              <span className={s.inputWrap}>
                <span className="muted">+91</span>
                <input inputMode="tel" defaultValue="98470 12345" aria-label="Mobile number" />
              </span>
            </label>
            <MuiButton variant="outlined" className={s.secondary} onClick={() => setStep("otp")}>
              Get OTP
            </MuiButton>
          </>
        ) : (
          <form
            className="stack g12"
            onSubmit={(e) => {
              e.preventDefault();
              if (otp === "123456") onDone();
              else setErr("Incorrect OTP. 2 attempts left.");
            }}
          >
            <p className="body-m muted">Enter the 6-digit OTP sent to +91 98470 •••45. (Prototype: 123456)</p>
            <label className={s.field}>
              <span>OTP</span>
              <span className={`${s.inputWrap} ${err ? s.inputErr : ""}`}>
                <input inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} autoFocus aria-label="OTP" className={s.otp} />
              </span>
              {err && <span className={s.errText}>{err}</span>}
            </label>
            <MuiButton type="submit" variant="contained" className={s.primary} disabled={otp.length !== 6}>
              Verify and sign in
            </MuiButton>
            <MuiButton type="button" variant="text" className={s.link} onClick={() => setStep("start")}>
              Change number
            </MuiButton>
          </form>
        )}
        <LangPicker />
      </div>
    </div>
  );
}
