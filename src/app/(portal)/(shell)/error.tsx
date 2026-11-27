"use client";

import ErrorView from "@/components/ui/ErrorView";

export default function SectionError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} reset={reset} />;
}
