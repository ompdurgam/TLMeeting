import type { Metadata } from "next";
import Archive from "@/features/archive/ArchiveView";

export const metadata: Metadata = { title: "Meeting Archive" };

export default function Page() {
  return <Archive />;
}
