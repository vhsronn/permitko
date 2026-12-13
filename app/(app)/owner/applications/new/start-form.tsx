"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { createApplication, type ActionState } from "../actions";

type Option = { id: string; name: string; detail: string; hasPermit: boolean };

export function StartForm({ businesses, preselect }: { businesses: Option[]; preselect?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createApplication, {});
  const e = state.errors ?? {};
  // Keep the owner's choices after an error (React resets the form after an action).
  const chosenBusiness = state.values?.business_id ?? preselect ?? (businesses.length === 1 ? businesses[0].id : "");
  const chosenType = state.values?.application_type ?? "new";
  const formKey = `${chosenBusiness}-${chosenType}-${JSON.stringify(e)}`;
  return (
    <form key={formKey} action={action} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <fieldset className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <legend className="sr-only">Business</legend>
        <h2 className="text-[19px] font-semibold">Which business is this permit for?</h2>
        {businesses.map((b) => (
          <label key={b.id} className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-ui)] border border-line px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/40">
            <input type="radio" name="business_id" value={b.id} defaultChecked={b.id === chosenBusiness} className="mt-1 accent-[var(--accent)]" />
            <span className="flex flex-col"><span className="font-semibold">{b.name}</span><span className="text-[13px] text-ink-soft">{b.detail}</span></span>
          </label>
        ))}
        {e.business_id ? <p className="text-[12px] text-bad">{e.business_id}</p> : null}
      </fieldset>
      <fieldset className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <legend className="sr-only">Application type</legend>
        <h2 className="text-[19px] font-semibold">Application type</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-ui)] border border-line px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/40">
            <input type="radio" name="application_type" value="new" defaultChecked={chosenType === "new"} className="mt-1 accent-[var(--accent)]" />
            <span className="flex flex-col"><span className="font-semibold">New business</span><span className="text-[13px] text-ink-soft">First permit for this business</span></span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-ui)] border border-line px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/40">
            <input type="radio" name="application_type" value="renewal" defaultChecked={chosenType === "renewal"} className="mt-1 accent-[var(--accent)]" />
            <span className="flex flex-col"><span className="font-semibold">Renewal</span><span className="text-[13px] text-ink-soft">Linked to your last permit for this business</span></span>
          </label>
        </div>
        {e.application_type ? <p className="text-[12px] text-bad">{e.application_type}</p> : null}
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href="/owner/applications" className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Starting…" : "Start application"}</Button>
      </div>
    </form>
  );
}
