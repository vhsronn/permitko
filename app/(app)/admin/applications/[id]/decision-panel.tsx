"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { approveApplication, returnApplication, type ReviewState } from "../actions";

// PK-17: approve once every office has approved, or return to the owner with
// remarks. The remarks start from the reasons already given.
export function DecisionPanel({ applicationId, canApprove, approveNote, suggestedRemarks }: {
  applicationId: string; canApprove: boolean | null; approveNote: string; suggestedRemarks: string;
}) {
  const [returned, returnAction, returning] = useActionState<ReviewState, FormData>(returnApplication, {});
  const [approved, approveAction, approving] = useActionState<ReviewState, FormData>(approveApplication, {});
  return (
    <section className="flex flex-col gap-5 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
      <h2 className="text-[19px] font-semibold">Decision</h2>
      {canApprove !== null ? (
        <form action={approveAction} className="flex flex-col gap-2 border-b border-line pb-5">
          <input type="hidden" name="application_id" value={applicationId} />
          <p className="text-[14px] text-ink-soft">{approveNote}</p>
          {approved.error ? <Alert tone="bad">{approved.error}</Alert> : null}
          <div><Button type="submit" disabled={!canApprove || approving}>{approving ? "Approving…" : "Approve application"}</Button></div>
        </form>
      ) : null}
      <form action={returnAction} className="flex flex-col gap-2">
        <input type="hidden" name="application_id" value={applicationId} />
        <label htmlFor="return-remarks" className="text-[13px] font-medium">Remarks for the owner</label>
        <textarea
          id="return-remarks" name="remarks" rows={4} maxLength={1000} required defaultValue={suggestedRemarks}
          placeholder="Say what the owner must fix or replace."
          className="rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none placeholder:text-muted focus-visible:border-accent"
        />
        <p className="text-[12px] text-ink-soft">The owner sees these remarks, fixes the application and resubmits it with the same number.</p>
        {returned.error ? <Alert tone="bad">{returned.error}</Alert> : null}
        <div><Button type="submit" kind="danger" disabled={returning}>{returning ? "Returning…" : "Return to the owner"}</Button></div>
      </form>
    </section>
  );
}
