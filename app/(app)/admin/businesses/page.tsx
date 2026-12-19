import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/status-chip";
import { formatDate } from "@/lib/format";
import { BARANGAYS, BUSINESS_TYPES } from "@/lib/reference";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Business records" };

type Biz = {
  id: string; business_name: string; trade_name: string | null; business_type: string; barangay: string; address: string;
  profiles: { full_name: string | null } | null;
  applications: { id: string; application_no: string | null; status: string; created_at: string }[];
  permits: { permit_no: string; expiry_date: string; status: string; issue_date: string }[];
};
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// PK-33 (UC-21): search every registered business and its applications and
// permits, by name, owner, application number or permit number.
async function BusinessesContent({ searchParams }: { searchParams: PageProps<"/admin/businesses">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim().toLowerCase();
  const type = one(sp.type);
  const barangay = one(sp.barangay);
  const supabase = await createClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const { data } = await supabase
    .from("businesses")
    .select("id, business_name, trade_name, business_type, barangay, address, profiles(full_name), applications(id, application_no, status, created_at), permits(permit_no, expiry_date, status, issue_date)")
    .order("business_name");
  const all = (data ?? []) as unknown as Biz[];
  const rows = all.filter((b) => {
    if (type && b.business_type !== type) return false;
    if (barangay && b.barangay !== barangay) return false;
    if (!q) return true;
    const hay = [b.business_name, b.trade_name, b.profiles?.full_name, ...b.applications.map((a) => a.application_no), ...b.permits.map((p) => p.permit_no)].join(" ").toLowerCase();
    return hay.includes(q);
  });
  const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="Business records" subtitle={`Every registered business in Cabuyao, with its latest application and permit. ${rows.length} of ${all.length} shown.`} />
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="text-[13px] font-medium">Search</label>
          <input id="q" name="q" defaultValue={one(sp.q)} placeholder="Business, owner, application or permit no." className={`${control} w-[300px]`} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="type" className="text-[13px] font-medium">Business type</label>
          <select id="type" name="type" defaultValue={type} className={control}><option value="">All types</option>{BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="barangay" className="text-[13px] font-medium">Barangay</label>
          <select id="barangay" name="barangay" defaultValue={barangay} className={control}><option value="">All barangays</option>{BARANGAYS.map((b) => <option key={b}>{b}</option>)}</select>
        </div>
        <button type="submit" className={buttonClass("secondary")}>Search</button>
        {q || type || barangay ? <Link href="/admin/businesses" className="px-2 py-2.5 text-[14px] font-semibold text-accent">Clear</Link> : null}
      </form>
      <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line-strong text-[12px] text-ink-soft">
            <tr><th className={th}>Business</th><th className={th}>Type</th><th className={th}>Owner</th><th className={th}>Latest application</th><th className={th}>Permit</th></tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const app = [...b.applications].filter((a) => a.status !== "draft").sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
              const permit = [...b.permits].sort((x, y) => y.issue_date.localeCompare(x.issue_date))[0];
              const active = permit && permit.status === "active" && permit.expiry_date >= today;
              return (
                <tr key={b.id} className="border-t border-line align-top first:border-t-0">
                  <td className="px-4 py-3"><span className="font-semibold">{b.business_name}</span>{b.trade_name ? <span className="text-ink-soft"> ({b.trade_name})</span> : null}<br /><span className="text-[12px] text-ink-soft">{b.address}, Brgy. {b.barangay}</span></td>
                  <td className="px-4 py-3">{b.business_type}</td>
                  <td className="px-4 py-3">{b.profiles?.full_name}</td>
                  <td className="px-4 py-3">
                    {app ? <div className="flex flex-col items-start gap-1"><Link href={`/admin/applications/${app.id}`} className="tabular font-semibold text-accent">{app.application_no}</Link><StatusChip status={app.status} /></div> : <span className="text-ink-soft">None submitted</span>}
                  </td>
                  <td className="px-4 py-3">
                    {permit ? <><span className="tabular font-semibold">{permit.permit_no}</span><br /><span className={`text-[12px] ${active ? "text-ok" : "text-ink-soft"}`}>{active ? `Active until ${formatDate(permit.expiry_date)}` : `Expired ${formatDate(permit.expiry_date)}`}</span></> : <span className="text-ink-soft">No permit</span>}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-soft">No business matches this search.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function BusinessesPage(props: PageProps<"/admin/businesses">) {
  return <Suspense fallback={<PageLoading title="Business records" />}><BusinessesContent searchParams={props.searchParams} /></Suspense>;
}
