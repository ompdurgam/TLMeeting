import type { Metadata } from "next";
import LoungeDisplay from "@/features/displays/LoungeDisplay";

export const metadata: Metadata = { title: "Waiting lounge display" };

export default function Page() {
  return <LoungeDisplay />;
}
