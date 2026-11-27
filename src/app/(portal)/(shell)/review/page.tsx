import type { Metadata } from "next";
import MinutesReview from "@/features/minutes-review/MinutesReview";

export const metadata: Metadata = { title: "AI Minutes Review" };

export default function Page() {
  return <MinutesReview />;
}
