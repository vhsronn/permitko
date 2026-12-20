"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { reviewDocument, type ReviewState } from "../actions";

// PK-14: Accept, or Reject with remarks, for one uploaded document.
export function DocumentDecision({ applicationId, documentId, label, status }: {
  applicationId: string; documentId: string; label: string; status: "pending" | "accepted" | "rejected";
}) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(reviewDocument, {});
  const [rejecting, setRejecting] = useState(false);
  const hidden = (
    <>
      <input type="hidden" name="application_id" value={applicationId} />
      <input type="hidden" name="document_id" value={documentId} />
    </>
  );

  if (rejecting) {
    return (
      <form action={action} className="flex w-full flex-col gap-2 sm:w-[340px]">
        {hidden}
        <input type="hidden" name="decision" value="rejected" />
        <label htmlFor={`remarks-${documentId}`} className="text-[13px] font-medium">Why is it rejected?</label>
        <textarea
          id={`remarks-${documentId}`} name="remarks" rows={2} maxLength={500} required autoFocus
          placeholder="For example: The scan is blurry. Upload a clearer copy."
          className="rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2 text-[14px] text-ink outline-none placeholder:text-muted focus-visible:border-accent"
        />
        {state.error ? <p role="alert" className="text-[12px] text-bad">{state.error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" kind="secondary" onClick={() => setRejecting(false)}>Cancel</Button>
          <Button type="submit" kind="danger" disabled={pending}>{pending ? "Saving…" : "Reject document"}</Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {status !== "accepted" ? (
          <form action={action}>
            {hidden}
            <input type="hidden" name="decision" value="accepted" />
            <Button type="submit" kind="secondary" disabled={pending} aria-label={`Accept ${label}`}>Accept</Button>
          </form>
        ) : null}
        {status !== "rejected" ? (
          <Button type="button" kind="danger" onClick={() => setRejecting(true)} aria-label={`Reject ${label}`}>Reject</Button>
        ) : null}
      </div>
      {state.error ? <p role="alert" className="max-w-[30ch] text-right text-[12px] text-bad">{state.error}</p> : null}
    </div>
  );
}
