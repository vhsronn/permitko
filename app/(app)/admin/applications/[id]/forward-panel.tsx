"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { forwardToOffices, type ReviewState } from "../actions";

// PK-15: lists the offices the application will go to, and forwards it once
// every document is accepted.
export function ForwardPanel({ applicationId, offices, blocker }: { applicationId: string; offices: string[]; blocker: string | null }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(forwardToOffices, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-semibold">Forward to reviewing offices</h2>
        <p className="text-[14px] text-ink-soft">The application goes to every active office that covers this business type.</p>
      </div>
      {offices.length ? (
        <ul className="flex flex-wrap gap-2">
          {offices.map((o) => <li key={o} className="rounded-[3px] bg-faint px-2.5 py-1 text-[13px] font-semibold">{o}</li>)}
        </ul>
      ) : null}
      {blocker ? <p className="text-[13px] text-warn">{blocker}</p> : null}
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <div>
        <Button type="submit" disabled={pending || Boolean(blocker)}>
          {pending ? "Forwarding…" : `Forward to ${offices.length} ${offices.length === 1 ? "office" : "offices"}`}
        </Button>
      </div>
    </form>
  );
}
