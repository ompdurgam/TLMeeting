"use client";

import { Download, Printer } from "@/components/icons";
import Button from "@/components/ui/Button";

export default function BriefActions() {
  return (
    <>
      <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
        Print
      </Button>
      <Button variant="secondary" icon={Download} onClick={() => window.print()}>
        Download PDF
      </Button>
    </>
  );
}
