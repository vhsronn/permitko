"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { releasePermit, type ReviewState } from "../actions";

// PK-25: shown once the fees are paid.
export function ReleasePanel({ applicationId, year }: { applicationId: string; year: number }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(releasePermit, {});
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-ui)] border border-accent bg-surface p-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-semibold">Release the permit</h2>
        <p className="text-[14px] text-ink-soft">Generates the permit with its permit and reference numbers, valid until December 31, {year}. The owner can then view and print it.</p>
        {state.error ? <div className="mt-2"><Alert tone="bad">{state.error}</Alert></div> : null}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Releasing…" : "Release permit"}</Button>
    </form>
  );
}
