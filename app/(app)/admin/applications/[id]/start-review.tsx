"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { startReview, type ReviewState } from "../actions";

export function StartReview({ applicationId }: { applicationId: string }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(startReview, {});
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-semibold">Waiting for the document check</h2>
        <p className="text-[14px] text-ink-soft">Start the review to accept or reject each document. The owner is told the application is under review.</p>
        {state.error ? <div className="mt-2"><Alert tone="bad">{state.error}</Alert></div> : null}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Starting…" : "Start document review"}</Button>
    </form>
  );
}
