import type { Metadata } from "next";
import AccountView from "@/features/account/AccountView";
import { currentContext } from "@/server/http/context";

export const metadata: Metadata = { title: "My account" };

export default async function Page() {
  const { parichay } = await currentContext();
  return <AccountView parichay={parichay} />;
}
