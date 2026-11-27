import type { Metadata } from "next";
import HallDisplay from "@/features/displays/HallDisplay";

export const metadata: Metadata = { title: "Hall LED display" };

export default function Page() {
  return <HallDisplay />;
}
