import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Permits" };

// PK-26: the owner's released permits, to view and print.
async function PermitsContent() {
  const supabase = await createClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const { data } = await supabase
    .from("permits")
    .select("id, permit_no, issue_date, expiry_date, status, businesses(business_name)")
    .order("issue_date", { ascending: false });
  const rows = data ?? [];
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="Permits" subtitle="Your released business permits. Print one and display it at your place of business." />
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className={th}>Permit no.</th><th className={th}>Business</th><th className={th}>Issued</th><th className={th}>Valid until</th><th className={th}>Status</th><th className={th}><span className="sr-only">Open</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = r.status === "active" && r.expiry_date >= today;
                const b = r.businesses as unknown as { business_name: string } | null;
                return (
                  <tr key={r.id} className="border-t border-line first:border-t-0">
                    <td className="tabular whitespace-nowrap px-4 py-3 font-semibold">{r.permit_no}</td>
                    <td className="px-4 py-3">{b?.business_name}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.issue_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.expiry_date)}</td>
                    <td className="px-4 py-3"><span className={`inline-flex whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${active ? "bg-ok-bg text-ok" : "bg-faint text-ink-soft"}`}>{active ? "Active" : "Expired"}</span></td>
                    <td className="px-4 py-3 text-right"><Link href={`/owner/permits/${r.id}`} className="font-semibold text-accent">View and print</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No permits yet</p>
          <p className="mt-1 max-w-[60ch] text-[14px] text-ink-soft">Your permit appears here once you pay the assessed fees and the BPLO releases it.</p>
        </div>
      )}
    </>
  );
}

export default function PermitsPage() {
  return (
    <Suspense fallback={<PageLoading title="Permits" />}>
      <PermitsContent />
    </Suspense>
  );
}
