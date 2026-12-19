import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "User accounts" };

type AdminUser = {
  id: string; email: string; full_name: string | null; role: string; office_name: string | null; position: string | null;
  is_active: boolean; created_at: string; last_sign_in_at: string | null; email_confirmed: boolean;
};
const ROLE_LABEL: Record<string, string> = { business_owner: "Business owner", bplo_admin: "BPLO admin", office_staff: "Office staff" };
const ROLE_TONE: Record<string, string> = { business_owner: "bg-faint text-ink-soft", bplo_admin: "bg-info-bg text-info", office_staff: "bg-accent-soft text-accent" };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// PK-27: every account, with search and a role filter.
async function UsersContent({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).toLowerCase();
  const role = one(sp.role);
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_users");
  const all = (data ?? []) as AdminUser[];
  const users = all.filter((u) => (!role || u.role === role) && (!q || `${u.full_name ?? ""} ${u.email}`.toLowerCase().includes(q)));
  const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="User accounts" subtitle="Everyone who can sign in to PermitKo, and the role each one has.">
        <Link href="/admin/users/new" className={buttonClass("primary", "no-underline")}>Add staff account</Link>
      </PageHeading>
      {one(sp.created) ? <Alert tone="ok" title="Account created.">{one(sp.created)} must confirm the email we sent, then sign in with the temporary password.</Alert> : null}
      {one(sp.updated) ? <Alert tone="ok" title="Role given.">{one(sp.updated)} already had an account. It now has the role you chose.</Alert> : null}
      {one(sp.saved) ? <Alert tone="ok">The account is saved.</Alert> : null}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-[13px] font-medium">Search</label>
          <input id="q" name="q" defaultValue={one(sp.q)} placeholder="Name or email" className={`${control} w-[260px]`} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="role" className="text-[13px] font-medium">Role</label>
          <select id="role" name="role" defaultValue={role} className={control}>
            <option value="">All roles</option>
            {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <button type="submit" className={buttonClass("secondary")}>Search</button>
      </form>
      <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line-strong text-[12px] text-ink-soft">
            <tr><th className={th}>Name</th><th className={th}>Role</th><th className={th}>Office</th><th className={th}>Last sign-in</th><th className={th}>Status</th><th className={th}><span className="sr-only">Edit</span></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line first:border-t-0">
                <td className="px-4 py-3"><span className="font-semibold">{u.full_name || "No name"}</span><br /><span className="text-[12px] text-ink-soft">{u.email}</span></td>
                <td className="px-4 py-3"><span className={`inline-flex whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${ROLE_TONE[u.role]}`}>{ROLE_LABEL[u.role]}</span></td>
                <td className="px-4 py-3">{u.office_name ?? (u.role === "bplo_admin" ? "BPLO" : "")}{u.position ? <><br /><span className="text-[12px] text-ink-soft">{u.position}</span></> : null}</td>
                <td className="whitespace-nowrap px-4 py-3">{u.last_sign_in_at ? formatDate(u.last_sign_in_at) : u.email_confirmed ? "Never" : "Email not confirmed"}</td>
                <td className="px-4 py-3">{u.is_active ? "Active" : <span className="font-semibold text-bad">Deactivated</span>}</td>
                <td className="px-4 py-3 text-right"><Link href={`/admin/users/${u.id}`} className="font-semibold text-accent">Edit</Link></td>
              </tr>
            ))}
            {users.length === 0 ? <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-soft">No accounts match this search.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function UsersPage(props: PageProps<"/admin/users">) {
  return <Suspense fallback={<PageLoading title="User accounts" />}><UsersContent searchParams={props.searchParams} /></Suspense>;
}
