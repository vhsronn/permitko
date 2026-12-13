"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { submitApplication, type ActionState } from "../actions";

export function SubmitForm({ applicationId, missing, resubmit }: { applicationId: string; missing: number; resubmit: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitApplication, {});
  return (
    <form action={action} className="flex flex-col items-end gap-3">
      <input type="hidden" name="application_id" value={applicationId} />
      {state.error ? <div className="self-stretch"><Alert tone="bad">{state.error}</Alert></div> : null}
      <p className="text-[13px] text-ink-soft">
        {missing > 0
          ? `Upload ${missing} more required ${missing === 1 ? "document" : "documents"} to submit.`
          : "Everything required is uploaded. The BPLO checks your documents next."}
      </p>
      <Button type="submit" disabled={pending || missing > 0}>
        {pending ? "Submitting…" : resubmit ? "Resubmit application" : "Submit application"}
      </Button>
    </form>
  );
}
