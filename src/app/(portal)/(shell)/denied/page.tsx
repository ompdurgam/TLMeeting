import type { Metadata } from "next";
import { currentContext } from "@/server/http/context";
import { Lock } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { roleInfo } from "@/config/roles";

export const metadata: Metadata = { title: "Permission denied" };

export default async function Denied() {
  const { role, who } = await currentContext();
  const info = roleInfo[role];
  return (
    <>
      <PageHeader title="Permission denied" />
      <Card>
        <EmptyState
          icon={Lock}
          title="You don't have access to this page"
          text={`You are signed in as ${who} (${info.label}). This page includes information outside that role. The attempt would be recorded in the audit log.`}
          action={<Button href={info.home}>Go to my dashboard</Button>}
        />
      </Card>
    </>
  );
}
