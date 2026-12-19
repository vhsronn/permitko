"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { assessFees, type ReviewState } from "../actions";

// PK-21: shown for an approved application whose fees are not assessed yet.
export function AssessPanel({ applicationId }: { applicationId: string }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(assessFees, {});
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-semibold">Assess the fees</h2>
        <p className="text-[14px] text-ink-soft">Computes the business tax and fees from this year&apos;s fee rates, then asks the owner to pay.</p>
        {state.error ? <div className="mt-2"><Alert tone="bad">{state.error}</Alert></div> : null}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Assessing…" : "Assess fees"}</Button>
    </form>
  );
}
