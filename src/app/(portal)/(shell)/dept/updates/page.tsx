import type { Metadata } from "next";
import UpdateSubmission from "@/features/department-portal/UpdateSubmission";

export const metadata: Metadata = { title: "Submit Updates" };

export default function Page() {
  return <UpdateSubmission />;
}
