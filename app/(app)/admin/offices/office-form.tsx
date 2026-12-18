"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { BUSINESS_TYPES } from "@/lib/reference";
import { createOffice, updateOffice, type OfficeFormState } from "./actions";

export type OfficeValues = { id: string; office_name: string; business_types: string[]; is_active: boolean };

export function OfficeForm({ office }: { office?: OfficeValues }) {
  const [state, action, pending] = useActionState<OfficeFormState, FormData>(office ? updateOffice : createOffice, {});
  const v = state.values ?? { office_name: office?.office_name ?? "", business_types: office?.business_types ?? [], is_active: office?.is_active ?? true };
  const e = state.errors ?? {};

  return (
    <form key={JSON.stringify(v)} action={action} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {office ? <input type="hidden" name="id" value={office.id} /> : null}
      <fieldset disabled={pending} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <Field label="Office name" name="office_name" required maxLength={80} defaultValue={v.office_name} error={e.office_name} />
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-ink">Business types</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {BUSINESS_TYPES.map((t) => (
              <label key={t} className="flex items-center gap-2 text-[14px]">
                <input type="checkbox" name="business_types" value={t} defaultChecked={v.business_types.includes(t)} className="size-4 accent-[var(--accent)]" />
                {t}
              </label>
            ))}
          </div>
          {e.business_types ? <p className="text-[12px] text-bad">{e.business_types}</p> : <p className="text-[12px] text-ink-soft">Leave all unchecked if this office reviews every business type.</p>}
        </div>
        {office ? (
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name="is_active" defaultChecked={v.is_active} className="size-4 accent-[var(--accent)]" />
            Active (can be assigned new applications)
          </label>
        ) : null}
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href="/admin/offices" className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save office"}</Button>
      </div>
    </form>
  );
}
