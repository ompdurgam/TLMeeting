"use client";

import { Card, PageHeader } from "@/components/ui/Card";
import type { Role } from "@/types/domain";

const guides: Record<Role, [string, string[]][]> = {
  chair: [
    ["Before a meeting", ["Open the Pre-Meeting Brief from the dashboard.", "Check which departments have not sent updates."]],
    ["During a meeting", ["Press Start meeting on the dashboard. The Meeting Section can also start it.", "Move through the items, note decisions, and end the meeting."]],
    ["After a meeting", ["Open Approve proceedings, read the document, then sign or ask for changes.", "Signing and issuing creates the action points and tells each department."]],
    ["Deadlines", ["Decide extension requests under Extension requests.", "Overdue items move up the escalation levels each day by themselves."]],
  ],
  section: [
    ["Prepare", ["Create TL Meeting: choose departments and agenda, then publish.", "Send reminders from the dashboard."]],
    ["During the meeting", ["Start the meeting, then open the Live Console. Record, or type what is said.", "Accept decisions and action points as they come. End the meeting when it is over."]],
    ["After the meeting", ["In AI Review, draft with AI or write, then verify each paragraph and action point.", "Send to the Chair. Every action point needs a department, officer and deadline."]],
  ],
  dept: [
    ["Updates", ["Open Submit Updates before the cut-off. Say what was done, with numbers.", "Attach proof as PDF, JPG or PNG."]],
    ["More time", ["Use Extension Requests. The Chair decides."]],
    ["Closing an item", ["Mark it Completed with proof. The Meeting Section verifies and closes it."]],
  ],
  admin: [
    ["People", ["Users: create an account and give the temporary password to the officer in person.", "Deactivating an account signs the person out at once."]],
    ["Records", ["Audit log shows who did what. Entries cannot be edited in the portal."]],
  ],
};

export default function HelpView({ role }: { role: Role }) {
  return (
    <>
      <PageHeader title="Help" description="How to do the main tasks." />
      <div className="grid cols-2">
        {guides[role].map(([title, steps]) => (
          <Card key={title} title={title}>
            <ul className="stack g8 body-l" style={{ paddingLeft: 20, margin: 0 }}>
              {steps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Card>
        ))}
        <Card title="Problems signing in">
          <p className="body-l" style={{ margin: 0 }}>
            An account locks for a while after several wrong passwords. Your administrator can give you a new temporary password.
          </p>
        </Card>
      </div>
    </>
  );
}
