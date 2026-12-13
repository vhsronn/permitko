"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveGrossSales, type ActionState } from "../actions";

export function GrossSalesForm({ applicationId, value }: { applicationId: string; value: number | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveGrossSales, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="application_id" value={applicationId} />
      <div className="min-w-[240px] flex-1">
        <Field label="Gross sales last year (PHP)" name="gross_sales_declared" inputMode="decimal" defaultValue={value ?? ""} error={state.errors?.gross_sales_declared} hint={state.ok ? "Saved." : "Used to compute your business tax."} />
      </div>
      <Button type="submit" kind="secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
    </form>
  );
}
