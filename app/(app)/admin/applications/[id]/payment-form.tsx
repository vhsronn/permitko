"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { peso } from "@/lib/assessment";
import { recordPayment, type PaymentState } from "../actions";

const CHANNELS = ["City Treasurer's Office (cash)", "City Treasurer's Office (manager's check)"];

// PK-23: OR number, amount, date and channel of a payment made at City Hall.
export function PaymentForm({ applicationId, total, today }: { applicationId: string; total: number; today: string }) {
  const [state, action, pending] = useActionState<PaymentState, FormData>(recordPayment, {});
  const v = state.values ?? { or_number: "", amount_paid: "", payment_date: today, payment_channel: CHANNELS[0] };
  const e = state.errors ?? {};
  return (
    <form action={action} key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] font-semibold">Record payment</h2>
        <p className="text-[14px] text-ink-soft">Copy the details from the official receipt the City Treasurer&apos;s Office gave the owner. The amount must be exactly {peso(total)}.</p>
      </div>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Official receipt (OR) number" name="or_number" defaultValue={v.or_number} error={e.or_number} required maxLength={40} placeholder="For example 2026-0451287" />
        <Field label="Amount paid (PHP)" name="amount_paid" inputMode="decimal" defaultValue={v.amount_paid} error={e.amount_paid} required placeholder={total.toFixed(2)} />
        <Field label="Payment date" name="payment_date" type="date" max={today} defaultValue={v.payment_date} error={e.payment_date} required />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="payment_channel" className="text-[13px] font-medium text-ink">Paid at</label>
          <select id="payment_channel" name="payment_channel" defaultValue={v.payment_channel} className="rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent">
            {CHANNELS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div><Button type="submit" disabled={pending}>{pending ? "Recording…" : "Record payment"}</Button></div>
    </form>
  );
}
