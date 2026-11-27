import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lock } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import ActionPointDetail from "@/features/action-points/ActionPointDetail";
import { currentContext } from "@/server/http/context";
import { findActionPoint } from "@/server/services/actionPointService";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: (await params).id };
}

function NotAllowed({ title, text, back }: { title: string; text: string; back: string }) {
  return (
    <Card>
      <EmptyState icon={Lock} title={title} text={text} action={<Button href="/actions">{back}</Button>} />
    </Card>
  );
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await currentContext();
  const ap = await findActionPoint((await params).id);
  if (!ap) notFound();
  if (ap.officeId !== ctx.office.id)
    return (
      <NotAllowed
        title="Outside your jurisdiction"
        text="This action point belongs to another chair’s office. Each chairperson sees only their own departments, meetings and action points."
        back="Back to action points"
      />
    );
  if (ctx.dept && ap.dept !== ctx.dept)
    return (
      <NotAllowed
        title="You don’t have access to this action point"
        text="It belongs to another department. Department officers can only see their own department’s items."
        back="Back to my action points"
      />
    );
  return <ActionPointDetail id={ap.id} role={ctx.role} />;
}
