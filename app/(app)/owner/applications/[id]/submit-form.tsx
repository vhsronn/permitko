"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { submitApplication, type ActionState } from "../actions";

// PK-13 and PK-18: submit, or resubmit after a return. Blocked while a
// required document is missing or a rejected one has not been replaced.
export function SubmitForm({ applicationId, missing, rejected, resubmit }: { applicationId: string; missing: number; rejected: number; resubmit: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitApplication, {});
  return (
    <form action={action} className="flex flex-col items-end gap-3">
      <input type="hidden" name="application_id" value={applicationId} />
      {state.error ? <div className="self-stretch"><Alert tone="bad">{state.error}</Alert></div> : null}
      <p className="text-[13px] text-ink-soft">
        {missing > 0
          ? `Upload ${missing} more required ${missing === 1 ? "document" : "documents"} to submit.`
          : rejected > 0
            ? `Replace ${rejected} rejected ${rejected === 1 ? "document" : "documents"} to resubmit.`
            : resubmit
              ? "Everything is ready. The BPLO checks your application again, and it keeps the same number."
              : "Everything required is uploaded. The BPLO checks your documents next."}
      </p>
      <Button type="submit" disabled={pending || missing > 0 || rejected > 0}>
        {pending ? "Submitting…" : resubmit ? "Resubmit application" : "Submit application"}
      </Button>
    </form>
  );
}
