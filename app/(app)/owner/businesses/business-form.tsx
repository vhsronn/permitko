"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { Business } from "@/lib/businesses";
import { BARANGAYS, BUSINESS_TYPES } from "@/lib/reference";
import { saveBusiness, type BusinessFormState } from "./actions";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function BusinessForm({ business, locked }: { business?: Business; locked?: boolean }) {
  const [state, action, pending] = useActionState<BusinessFormState, FormData>(saveBusiness, {});
  const v: Record<string, string> = state.values ?? Object.fromEntries(Object.entries(business ?? {}).map(([k, x]) => [k, str(x)]));
  const e = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {business ? <input type="hidden" name="id" value={business.id} /> : null}
      <fieldset disabled={locked || pending} className="flex flex-col gap-6">
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Business information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name" name="business_name" required defaultValue={v.business_name} error={e.business_name} />
            <Field label="Trade name (optional)" name="trade_name" defaultValue={v.trade_name} error={e.trade_name} />
            <Select key={`business_type-${v.business_type}`} label="Business type" name="business_type" options={BUSINESS_TYPES} required defaultValue={v.business_type} error={e.business_type} />
            <Field label="Line of business (optional)" name="line_of_business" placeholder="Printing and photocopying" defaultValue={v.line_of_business} error={e.line_of_business} />
            <Field label="TIN (optional)" name="tin" placeholder="123-456-789-000" inputMode="numeric" defaultValue={v.tin} error={e.tin} />
            <Field label="DTI, SEC or CDA registration no. (optional)" name="dti_sec_number" defaultValue={v.dti_sec_number} error={e.dti_sec_number} />
          </div>
        </section>
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Location</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street address" name="address" required placeholder="Blk 4 Lot 12, Mabini St." defaultValue={v.address} error={e.address} />
            <Select key={`barangay-${v.barangay}`} label="Barangay" name="barangay" options={BARANGAYS} required defaultValue={v.barangay} error={e.barangay} />
          </div>
        </section>
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-[19px] font-semibold">Size of the business</h2>
            <p className="text-[13px] text-ink-soft">Used to compute your business tax and fees.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Capital investment (PHP)" name="capital_investment" required inputMode="decimal" placeholder="350000" defaultValue={v.capital_investment} error={e.capital_investment} />
            <Field label="Gross sales last year (PHP, for renewals)" name="gross_sales" inputMode="decimal" defaultValue={v.gross_sales} error={e.gross_sales} />
            <Field label="Number of employees (optional)" name="number_of_employees" inputMode="numeric" defaultValue={v.number_of_employees} error={e.number_of_employees} />
            <Field label="Floor area in sq m (optional)" name="floor_area" inputMode="decimal" defaultValue={v.floor_area} error={e.floor_area} />
          </div>
        </section>
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href="/owner/businesses" className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        {locked ? null : <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save business"}</Button>}
      </div>
    </form>
  );
}
