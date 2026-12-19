"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { BUSINESS_TYPES } from "@/lib/reference";
import { saveFeeRate, type FeeFormState } from "./actions";

export type FeeValues = { id: string; fee_name: string; fee_type: string; business_type: string; rate_value: string; min_amount: string; max_amount: string; effective_year: string; is_active: boolean };

export const FEE_TYPES = [
  ["fixed", "Fixed amount", "The rate is the amount in pesos."],
  ["percent_of_gross_sales", "Business tax", "A percent of the declared capital (new business) or last year's gross sales (renewal)."],
  ["percent_of_fees", "Percent of the other fees", "A percent of all the other fees added up, like the fire safety inspection fee."],
] as const;

const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";

// PK-29: add or edit one fee rate.
export function FeeForm({ fee, year, feeNames }: { fee?: FeeValues; year: number; feeNames: string[] }) {
  const [state, action, pending] = useActionState<FeeFormState, FormData>(saveFeeRate, {});
  const start = fee ? { ...fee, fee_type: fee.fee_type === "percent_of_capital" ? "percent_of_gross_sales" : fee.fee_type, is_active: fee.is_active ? "on" : "" } : null;
  const v = state.values ?? start ?? { fee_name: "", fee_type: "fixed", business_type: "", rate_value: "", min_amount: "", max_amount: "", effective_year: String(year), is_active: "on" };
  const [type, setType] = useState(v.fee_type);
  const e = state.errors ?? {};
  const percent = type !== "fixed";

  return (
    <form action={action} key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {fee ? <input type="hidden" name="id" value={fee.id} /> : null}
      <fieldset disabled={pending} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fee name" name="fee_name" defaultValue={v.fee_name} error={e.fee_name} list="fee-names" required maxLength={80} />
          <datalist id="fee-names">{feeNames.map((n) => <option key={n} value={n} />)}</datalist>
          <Field label="Year" name="effective_year" inputMode="numeric" defaultValue={v.effective_year} error={e.effective_year} required />
        </div>
        <fieldset className="flex flex-col gap-2.5">
          <legend className="pb-2 text-[13px] font-medium">Computed as</legend>
          {FEE_TYPES.map(([value, label, note]) => (
            <label key={value} className="flex items-start gap-2.5 text-[14px]">
              <input type="radio" name="fee_type" value={value} checked={type === value} onChange={() => setType(value)} className="mt-0.5 size-4 accent-[var(--accent)]" />
              <span>{label}<span className="block text-[12px] text-ink-soft">{note}</span></span>
            </label>
          ))}
          {e.fee_type ? <p className="text-[12px] text-bad">{e.fee_type}</p> : null}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="business_type" className="text-[13px] font-medium">Business type</label>
            <select id="business_type" name="business_type" defaultValue={v.business_type} className={control}>
              <option value="">Every business type</option>
              {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <p className="text-[12px] text-ink-soft">A rate for one business type replaces the rate for every type with the same name.</p>
          </div>
          <Field label={percent ? "Rate (percent)" : "Amount (PHP)"} name="rate_value" inputMode="decimal" defaultValue={v.rate_value} error={e.rate_value} required hint={percent ? "For example 0.70 for 0.70%." : "For example 1500."} />
          <Field label="Minimum amount (PHP, optional)" name="min_amount" inputMode="decimal" defaultValue={v.min_amount} error={e.min_amount} />
          <Field label="Maximum amount (PHP, optional)" name="max_amount" inputMode="decimal" defaultValue={v.max_amount} error={e.max_amount} />
        </div>
        {fee ? (
          <label className="flex items-start gap-2.5 text-[14px]">
            <input type="checkbox" name="is_active" defaultChecked={v.is_active === "on"} className="mt-0.5 size-4 accent-[var(--accent)]" />
            <span>Active<span className="block text-[12px] text-ink-soft">Only active rates are used to assess new applications. Past assessments don&apos;t change.</span></span>
          </label>
        ) : null}
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href={`/admin/fees?year=${v.effective_year}`} className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save fee rate"}</Button>
      </div>
    </form>
  );
}
