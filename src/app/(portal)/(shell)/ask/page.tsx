import type { Metadata } from "next";
import AskAI from "@/features/ask-ai/AskAI";

export const metadata: Metadata = { title: "Ask AI" };

export default function Page() {
  return <AskAI />;
}
