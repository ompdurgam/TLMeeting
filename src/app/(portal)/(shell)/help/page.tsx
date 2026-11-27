import type { Metadata } from "next";
import HelpView from "@/features/help/HelpView";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "Help" };

export default async function Page() {
  return <HelpView role={(await currentContext()).role} />;
}
