import { Pencil } from "@/components/icons";
import Button from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function Summary({
  title,
  rows,
  onEdit,
}: {
  title: string;
  rows: [string, string][];
  onEdit: () => void;
}) {
  return (
    <Card
      title={title}
      actions={
        <Button size="s" variant="ghost" icon={Pencil} onClick={onEdit}>
          Edit
        </Button>
      }
    >
      <dl className="divide-y divide-bd text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-1 gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[180px_1fr]">
            <dt className="text-xs font-semibold uppercase tracking-wider text-t3">{k}</dt>
            <dd className="font-medium text-t1">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
