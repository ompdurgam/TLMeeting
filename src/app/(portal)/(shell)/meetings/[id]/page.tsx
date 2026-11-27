import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MeetingPage from "@/features/meeting-workspace/MeetingPage";
import { currentContext } from "@/server/http/context";

const valid = (id: string) => /^m\d{1,6}$/.test(id);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: valid(id) ? `Meeting #${id.slice(1)}` : "Meeting" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!valid(id)) notFound();
  const { role, dept } = await currentContext();
  return <MeetingPage id={id} role={role} onlyDept={dept} />;
}
