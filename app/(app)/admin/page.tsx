import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusChip } from "@/components/ui/status-chip";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../_components/page-heading";
import { PageLoading } from "../_components/page-loading";

export const metadata: Metadata = { title: "Application queue" };

const COUNTED = [
  ["submitted", "Waiting for document check"],
  ["for_office_review", "With reviewing offices"],
  ["returned", "Returned to owner"],
  ["for_payment", "For payment"],
] as const;

async function AdminHomeContent() {
  const supabase = await createClient();
  const { data: apps } = await supabase
    .from("applications")
    .select("id, application_no, application_type, status, remarks, submitted_at, businesses(business_name, barangay), profiles!applications_applicant_id_fkey(full_name), office_reviews(result)")
    .neq("status", "draft")
    .order("submitted_at", { ascending: true });
  const rows = apps ?? [];
  const count = (s: string) => rows.filter((a) => a.status === s).length;
  const queue = rows.filter((a) => a.status === "submitted" || a.status === "under_document_review");
  const withOffices = rows.filter((a) => a.status === "for_office_review");
  // PK-33: approved applications whose fees still need assessing, and paid
  // ones waiting for their permit, were only reachable from other pages.
  const nextSteps = rows.filter((a) => a.status === "approved" || a.status === "paid");

  return (
    <>
      <PageHeading title="Applications to process" subtitle="Oldest first. Open an application to check its documents." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {COUNTED.map(([s, label]) => (
          <div key={s} className="flex flex-col gap-1 rounded-[var(--radius-ui)] border border-line bg-surface p-4">
            <p className="text-[13px] text-ink-soft">{label}</p>
            <p className="tabular font-display text-[30px] font-medium leading-none">{count(s)}</p>
          </div>
        ))}
      </div>
      {queue.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Owner</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Submitted</th><th className="px-4 py-2.5 font-medium">Status</th></tr>
            </thead>
            <tbody>
              {queue.map((a) => {
                const b = a.businesses as unknown as { business_name: string; barangay: string } | null;
                const o = a.profiles as unknown as { full_name: string | null } | null;
                return (
                  <tr key={a.id} className="border-t border-line first:border-t-0">
                    <td className="tabular px-4 py-3 font-semibold"><Link href={`/admin/applications/${a.id}`} className="text-accent">{a.application_no}</Link></td>
                    <td className="px-4 py-3"><span className="font-semibold">{b?.business_name}</span><br /><span className="text-[12px] text-ink-soft">Brgy. {b?.barangay}</span></td>
                    <td className="px-4 py-3">{o?.full_name}</td>
                    <td className="px-4 py-3">{a.application_type === "new" ? "New" : "Renewal"}{a.remarks ? <><br /><span className="text-[12px] font-semibold text-warn">Resubmitted</span></> : null}</td>
                    <td className="px-4 py-3">{formatDate(a.submitted_at)}</td>
                    <td className="px-4 py-3"><StatusChip status={a.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">The queue is empty</p>
          <p className="mt-1 text-[14px] text-ink-soft">Submitted applications will appear here, oldest first.</p>
        </div>
      )}
      {nextSteps.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[21px] font-semibold">Ready for your next step</h2>
          <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line-strong text-[12px] text-ink-soft">
                <tr><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Status</th><th className="px-4 py-2.5 font-medium">Next step</th></tr>
              </thead>
              <tbody>
                {nextSteps.map((a) => {
                  const b = a.businesses as unknown as { business_name: string; barangay: string } | null;
                  return (
                    <tr key={a.id} className="border-t border-line first:border-t-0">
                      <td className="tabular px-4 py-3 font-semibold"><Link href={`/admin/applications/${a.id}`} className="text-accent">{a.application_no}</Link></td>
                      <td className="px-4 py-3"><span className="font-semibold">{b?.business_name}</span><br /><span className="text-[12px] text-ink-soft">Brgy. {b?.barangay}</span></td>
                      <td className="px-4 py-3"><StatusChip status={a.status} /></td>
                      <td className="px-4 py-3">{a.status === "paid" ? "Release the permit" : "Assess the fees"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {withOffices.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[21px] font-semibold">With reviewing offices</h2>
          <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line-strong text-[12px] text-ink-soft">
                <tr><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Offices done</th><th className="px-4 py-2.5 font-medium">Next step</th></tr>
              </thead>
              <tbody>
                {withOffices.map((a) => {
                  const b = a.businesses as unknown as { business_name: string; barangay: string } | null;
                  const results = (a.office_reviews as unknown as { result: string }[] | null) ?? [];
                  const done = results.filter((r) => r.result !== "pending").length;
                  const returned = results.some((r) => r.result === "returned");
                  return (
                    <tr key={a.id} className="border-t border-line first:border-t-0">
                      <td className="tabular px-4 py-3 font-semibold"><Link href={`/admin/applications/${a.id}`} className="text-accent">{a.application_no}</Link></td>
                      <td className="px-4 py-3"><span className="font-semibold">{b?.business_name}</span><br /><span className="text-[12px] text-ink-soft">Brgy. {b?.barangay}</span></td>
                      <td className="tabular px-4 py-3">{done} of {results.length}</td>
                      <td className="px-4 py-3">{returned ? "An office returned it" : done === results.length ? "Ready for your decision" : "Waiting for inspections"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}

export default function AdminHome() {
  return (
    <Suspense fallback={<PageLoading title="Applications to process" />}>
      <AdminHomeContent />
    </Suspense>
  );
}
