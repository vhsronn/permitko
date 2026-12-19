"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { addStaff, updateUser, type UserFormState } from "./actions";

export type Office = { id: string; office_name: string };
export type UserValues = { id: string; email: string; full_name: string; role: string; office_id: string; position: string; is_active: boolean };

const ROLE_OPTIONS = [
  ["bplo_admin", "BPLO admin", "Processes applications and manages the system."],
  ["office_staff", "Reviewing office staff", "Records inspection results for one office."],
  ["business_owner", "Business owner", "Applies for permits. Owners register on their own."],
] as const;

const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";

// PK-27: one form for adding a staff account and editing any account.
export function UserForm({ offices, user, isSelf }: { offices: Office[]; user?: UserValues; isSelf?: boolean }) {
  const [state, action, pending] = useActionState<UserFormState, FormData>(user ? updateUser : addStaff, {});
  const v = state.values ?? {
    full_name: user?.full_name ?? "", email: user?.email ?? "", role: user?.role ?? "office_staff",
    office_id: user?.office_id ?? "", position: user?.position ?? "", is_active: user?.is_active === false ? "" : "on",
  };
  const [role, setRole] = useState(v.role);
  const e = state.errors ?? {};
  const roles = user ? ROLE_OPTIONS : ROLE_OPTIONS.filter(([r]) => r !== "business_owner");

  return (
    <form action={action} key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-6" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      {user ? <input type="hidden" name="id" value={user.id} /> : null}
      <fieldset disabled={pending} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="full_name" defaultValue={v.full_name} error={e.full_name} required maxLength={120} />
          {user ? (
            <div className="flex flex-col gap-1.5"><span className="text-[13px] font-medium">Email</span><p className="py-2.5 text-[14px]">{user.email}</p></div>
          ) : (
            <Field label="Email" name="email" type="email" defaultValue={v.email} error={e.email} required />
          )}
        </div>
        <fieldset className="flex flex-col gap-2.5">
          <legend className="pb-2 text-[13px] font-medium">Role</legend>
          {roles.map(([value, label, note]) => (
            <label key={value} className="flex items-start gap-2.5 text-[14px]">
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} disabled={isSelf && value !== "bplo_admin"} className="mt-0.5 size-4 accent-[var(--accent)]" />
              <span>{label}<span className="block text-[12px] text-ink-soft">{note}</span></span>
            </label>
          ))}
          {e.role ? <p className="text-[12px] text-bad">{e.role}</p> : null}
        </fieldset>
        {role === "office_staff" ? (
          <div className="flex flex-col gap-1.5 sm:max-w-[360px]">
            <label htmlFor="office_id" className="text-[13px] font-medium">Office</label>
            <select id="office_id" name="office_id" defaultValue={v.office_id} className={`${control} ${e.office_id ? "border-bad" : ""}`}>
              <option value="">Choose the office</option>
              {offices.map((o) => <option key={o.id} value={o.id}>{o.office_name}</option>)}
            </select>
            {e.office_id ? <p className="text-[12px] text-bad">{e.office_id}</p> : null}
          </div>
        ) : null}
        {role !== "business_owner" ? (
          <div className="sm:max-w-[360px]"><Field label="Position (optional)" name="position" defaultValue={v.position} maxLength={80} placeholder="For example Licensing Officer" /></div>
        ) : null}
        {user ? (
          <label className="flex items-start gap-2.5 text-[14px]">
            <input type="checkbox" name="is_active" defaultChecked={v.is_active === "on"} disabled={isSelf} className="mt-0.5 size-4 accent-[var(--accent)]" />
            <span>Active<span className="block text-[12px] text-ink-soft">A deactivated account cannot sign in. Its records stay.</span></span>
          </label>
        ) : (
          <div className="sm:max-w-[360px]">
            <Field label="Temporary password" name="password" type="password" autoComplete="new-password" error={e.password} required hint="At least 8 characters with a letter and a number. Give it to the person privately." />
          </div>
        )}
        {isSelf ? <input type="hidden" name="is_active" value="on" /> : null}
        {isSelf ? <p className="text-[12px] text-ink-soft">This is your own account, so you can&apos;t remove your admin access or deactivate it.</p> : null}
      </fieldset>
      <div className="flex justify-end gap-3">
        <Link href="/admin/users" className={buttonClass("secondary", "no-underline")}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : user ? "Save account" : "Add account"}</Button>
      </div>
    </form>
  );
}
