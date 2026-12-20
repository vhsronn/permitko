import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../_components/page-heading";
import { PageLoading } from "../_components/page-loading";

export const metadata: Metadata = { title: "Assigned inspections" };

async function OfficeHomeContent() {
  const profile = await getCurrentProfile();
  if (!profile) return null; // signed out or deactivated: the layout redirects
  const supabase = await createClient();
  const { data: reviews } = await supabase
    .from("office_reviews")
    .select("id, result, inspection_date, applications(application_no, businesses(business_name, barangay))")
    .eq("result", "pending")
    .order("created_at", { ascending: true });
  const rows = reviews ?? [];
  const office = profile.officeName ?? "your office";

  return (
    <>
      <PageHeading
        title={`Inspections for ${office}`}
        subtitle={rows.length === 1 ? "1 business is waiting for your inspection." : `${rows.length} businesses are waiting for your inspection.`}
      />
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Inspection date</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const a = r.applications as unknown as { application_no: string; businesses: { business_name: string; barangay: string } | null } | null;
                return (
                  <tr key={r.id} className="border-t border-line first:border-t-0">
                    <td className="px-4 py-3"><Link href={`/office/inspections/${r.id}`} className="font-semibold text-accent">{a?.businesses?.business_name}</Link><br /><span className="text-[12px] text-ink-soft">Brgy. {a?.businesses?.barangay}</span></td>
                    <td className="tabular px-4 py-3">{a?.application_no}</td>
                    <td className="px-4 py-3">{r.inspection_date ?? "Not scheduled"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">Nothing to inspect</p>
          <p className="mt-1 text-[14px] text-ink-soft">Applications the BPLO forwards to {office} will appear here.</p>
        </div>
      )}
    </>
  );
}

export default function OfficeHome() {
  return (
    <Suspense fallback={<PageLoading title="Assigned inspections" />}>
      <OfficeHomeContent />
    </Suspense>
  );
}
