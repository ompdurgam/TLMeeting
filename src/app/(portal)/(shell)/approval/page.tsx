import type { Metadata } from "next";
import Approval from "@/features/approval/ApprovalView";

export const metadata: Metadata = { title: "Approve & Issue Proceedings" };

export default function Page() {
  return <Approval />;
}
