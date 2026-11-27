"use client";

import Chip from "@mui/material/Chip";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import { RotateCcw } from "@/components/icons";
import type { Stage } from "@/types/domain";
import s from "./records.module.css";

const stages: Stage[] = ["Draft", "Verified", "Assigned", "In Progress", "Completed Pending Verification", "Closed"];

/** Action point lifecycle. Completed is not Closed: evidence is verified in between. */
export default function Lifecycle({ stage }: { stage: Stage }) {
  const at = stage === "Reopened" ? stages.indexOf("In Progress") : stages.indexOf(stage);
  return (
    <div className={s.lifeWrap}>
      {stage === "Reopened" && <Chip component="span" size="small" className={s.reopened} icon={<RotateCcw size={15} aria-hidden />} label="Reopened after verification" />}
      <Stepper activeStep={stage === "Closed" ? stages.length : at} alternativeLabel className={s.life} aria-label={`Lifecycle: ${stage}`}>
        {stages.map((x) => (
          <Step key={x}>
            <StepLabel>{x}</StepLabel>
          </Step>
        ))}
      </Stepper>
    </div>
  );
}
