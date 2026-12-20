"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { recordResult, type ResultState } from "../../actions";

const options = [
  ["approved", "Approved", "The business meets this office's requirements."],
  ["returned", "Returned", "The owner must fix something first. Say what in the remarks."],
] as const;

// PK-16: inspection date, Approved or Returned, and remarks.
export function ResultForm({ reviewId, today, initial }: {
  reviewId: string; today: string; initial: { result: string; inspection_date: string; remarks: string };
}) {
  const [state, action, pending] = useActionState<ResultState, FormData>(recordResult, {});
  const v = state.values ?? initial;
  return (
    <form action={action} key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-4">
      <input type="hidden" name="review_id" value={reviewId} />
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <div className="max-w-[240px]">
        <Field label="Inspection date" name="inspection_date" type="date" max={today} defaultValue={v.inspection_date} error={state.errors?.inspection_date} required />
      </div>
      <fieldset className="flex flex-col gap-2.5" aria-describedby={state.errors?.result ? "result-error" : undefined}>
        <legend className="pb-2 text-[13px] font-medium">Result</legend>
        {options.map(([value, label, note]) => (
          <label key={value} className="flex items-start gap-2.5 text-[14px]">
            <input type="radio" name="result" value={value} defaultChecked={v.result === value} className="mt-0.5 size-4 accent-[var(--accent)]" />
            <span>{label}<span className="block text-[12px] text-ink-soft">{note}</span></span>
          </label>
        ))}
        {state.errors?.result ? <p id="result-error" className="text-[12px] text-bad">{state.errors.result}</p> : null}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="remarks" className="text-[13px] font-medium">Remarks</label>
        <textarea
          id="remarks" name="remarks" rows={3} maxLength={1000} defaultValue={v.remarks}
          aria-invalid={state.errors?.remarks ? true : undefined}
          placeholder="What you checked, or what the owner must fix."
          className={`rounded-[var(--radius-ui)] border bg-surface px-3 py-2.5 text-[14px] text-ink outline-none placeholder:text-muted focus-visible:border-accent ${state.errors?.remarks ? "border-bad" : "border-line-field"}`}
        />
        {state.errors?.remarks ? <p className="text-[12px] text-bad">{state.errors.remarks}</p> : null}
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save result"}</Button></div>
    </form>
  );
}
