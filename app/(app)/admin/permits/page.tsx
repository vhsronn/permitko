import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Released permits" };

type Row = {
  id: string; permit_no: string; reference_no: string; issue_date: string; expiry_date: string; status: string; application_id: string | null;
  businesses: { business_name: string; barangay: string; profiles: { full_name: string | null } | null } | null;
};

// PK-25: every permit the BPLO has released, newest first.
async function PermitsContent() {
  const supabase = await createClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const { data } = await supabase
    .from("permits")
    .select("id, permit_no, reference_no, issue_date, expiry_date, status, application_id, businesses(business_name, barangay, profiles(full_name))")
    .order("issue_date", { ascending: false }).order("permit_no", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="Released permits" subtitle="Every business permit the BPLO has released, newest first." />
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className={th}>Permit no.</th><th className={th}>Business</th><th className={th}>Owner</th><th className={th}>Issued</th><th className={th}>Valid until</th><th className={th}>Status</th><th className={th}><span className="sr-only">Open</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = r.status === "active" && r.expiry_date >= today;
                return (
                  <tr key={r.id} className="border-t border-line first:border-t-0">
                    <td className="tabular whitespace-nowrap px-4 py-3 font-semibold">
                      {r.application_id ? <Link href={`/admin/applications/${r.application_id}`} className="text-accent">{r.permit_no}</Link> : r.permit_no}
                      <br /><span className="text-[12px] font-normal text-ink-soft">{r.reference_no}</span>
                    </td>
                    <td className="px-4 py-3"><span className="font-semibold">{r.businesses?.business_name}</span><br /><span className="text-[12px] text-ink-soft">Brgy. {r.businesses?.barangay}</span></td>
                    <td className="px-4 py-3">{r.businesses?.profiles?.full_name}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.issue_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.expiry_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${active ? "bg-ok-bg text-ok" : "bg-faint text-ink-soft"}`}>{active ? "Active" : "Expired"}</span>
                    </td>
                    <td className="px-4 py-3 text-right"><Link href={`/admin/permits/${r.id}`} className="font-semibold text-accent">View</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No permits released yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Permits appear here when you release them from a paid application.</p>
        </div>
      )}
    </>
  );
}

export default function PermitsPage() {
  return (
    <Suspense fallback={<PageLoading title="Released permits" />}>
      <PermitsContent />
    </Suspense>
  );
}
