"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { BUSINESS_TYPES } from "@/lib/reference";
import { createRequirement, updateRequirement, type RequirementFormState } from "./actions";

export type RequirementValues = {
  id: string; name: string; description: string | null; applies_to: string[]; business_types: string[]; is_required: boolean; is_active: boolean;
};

export function RequirementForm({ requirement }: { requirement?: RequirementValues }) {
  const [state, action, pending] = useActionState<RequirementFormState, FormData>(requirement ? updateRequirement : createRequirement, {});
  const v = state.values ?? {
    name: requirement?.name ?? "",
    description: requirement?.description ?? "",
    applies_to: requirement?.applies_to ?? ["new", "renewal"],
    business_types: requirement?.business_types ?? [],
    is_required: requirement?.is_required ?? true,
    is_active: requirement?.is_active ?? true,
  };
  const e = state.errors ?? {};

  return (
    <form key={JSON.stringify(v)} action={action} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {requirement ? <input type="hidden" name="id" value={requirement.id} /> : null}
      <fieldset disabled={pending} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <Field label="Document name" name="name" required maxLength={120} defaultValue={v.name} error={e.name} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="text-[13px] font-medium text-ink">Description (optional)</label>
          <textarea
            id="description" name="description" rows={3} maxLength={500} defaultValue={v.description}
            aria-invalid={e.description ? true : undefined}
            className={`rounded-[var(--radius-ui)] border bg-surface px-3 py-2.5 text-[14px] text-ink outline-none transition-colors duration-150 placeholder:text-muted focus-visible:border-accent ${e.description ? "border-bad" : "border-line-field"}`}
          />
          {e.description ? <p className="text-[12px] text-bad">{e.description}</p> : null}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-ink">Applies to</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" name="applies_to" value="new" defaultChecked={v.applies_to.includes("new")} className="size-4 accent-[var(--accent)]" />
              New application
            </label>
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" name="applies_to" value="renewal" defaultChecked={v.applies_to.includes("renewal")} className="size-4 accent-[var(--accent)]" />
              Renewal
            </label>
          </div>
          {e.applies_to ? <p className="text-[12px] text-bad">{e.applies_to}</p> : null}
        </div>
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
          {e.business_types ? <p className="text-[12px] text-bad">{e.business_types}</p> : <p className="text-[12px] text-ink-soft">Leave all unchecked if every business type needs this document.</p>}
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" name="is_required" defaultChecked={v.is_required} className="size-4 accent-[var(--accent)]" />
          Required (owners cannot submit without it)
        </label>
        {requirement ? (
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name="is_active" defaultChecked={v.is_active} className="size-4 accent-[var(--accent)]" />
            Active (shown on the owner&apos;s checklist)
          </label>
        ) : null}
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href="/admin/requirements" className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save document"}</Button>
      </div>
    </form>
  );
}
