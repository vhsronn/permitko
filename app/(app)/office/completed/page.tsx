import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Completed inspections" };

const tone = { approved: "bg-ok-bg text-ok", returned: "bg-bad-bg text-bad" } as const;
const label = { approved: "Approved", returned: "Returned" } as const;

// PK-16: every result this office has recorded, newest first.
async function CompletedContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("office_reviews")
    .select("id, result, remarks, inspection_date, reviewed_at, applications(application_no, businesses(business_name, barangay))")
    .neq("result", "pending")
    .order("reviewed_at", { ascending: false });
  const rows = data ?? [];

  return (
    <>
      <PageHeading title="Completed inspections" subtitle="Results your office has recorded, newest first." />
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Inspected</th><th className="px-4 py-2.5 font-medium">Result</th><th className="px-4 py-2.5 font-medium">Remarks</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const a = r.applications as unknown as { application_no: string; businesses: { business_name: string; barangay: string } | null } | null;
                const result = r.result as keyof typeof label;
                return (
                  <tr key={r.id} className="border-t border-line align-top first:border-t-0">
                    <td className="px-4 py-3"><Link href={`/office/inspections/${r.id}`} className="font-semibold text-accent">{a?.businesses?.business_name}</Link><br /><span className="text-[12px] text-ink-soft">Brgy. {a?.businesses?.barangay}</span></td>
                    <td className="tabular whitespace-nowrap px-4 py-3">{a?.application_no}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.inspection_date)}</td>
                    <td className="px-4 py-3"><span className={`inline-flex whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${tone[result]}`}>{label[result]}</span></td>
                    <td className="max-w-[40ch] px-4 py-3 text-ink-soft">{r.remarks ?? "None"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No results yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Inspections you complete will be listed here.</p>
        </div>
      )}
    </>
  );
}

export default function CompletedPage() {
  return (
    <Suspense fallback={<PageLoading title="Completed inspections" />}>
      <CompletedContent />
    </Suspense>
  );
}
