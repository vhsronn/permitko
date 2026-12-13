"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { VALID_ID_TYPES } from "@/lib/reference";
import { saveOwnerDetails, type BusinessFormState } from "./actions";

export type OwnerDetails = { full_name: string; contact_number: string; address: string; valid_id_type: string; valid_id_number: string };

export function OwnerDetailsForm({ details }: { details: OwnerDetails }) {
  const [state, action, pending] = useActionState<BusinessFormState, FormData>(saveOwnerDetails, {});
  const v = { ...details, ...(state.values ?? {}) };
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {state.saved ? <Alert tone="ok">Your details are saved.</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="full_name" required autoComplete="name" defaultValue={v.full_name} error={e.full_name} />
        <Field label="Mobile number" name="contact_number" type="tel" autoComplete="tel" placeholder="09171234567" defaultValue={v.contact_number} error={e.contact_number} />
        <Field label="Home address" name="address" autoComplete="street-address" defaultValue={v.address} error={e.address} />
        <Select key={`valid_id_type-${v.valid_id_type}`} label="Valid ID" name="valid_id_type" options={VALID_ID_TYPES} defaultValue={v.valid_id_type} error={e.valid_id_type} />
        <Field label="ID number" name="valid_id_number" defaultValue={v.valid_id_number} error={e.valid_id_number} />
      </div>
      <div><Button type="submit" kind="secondary" disabled={pending}>{pending ? "Saving…" : "Save my details"}</Button></div>
    </form>
  );
}
