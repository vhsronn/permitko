import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { peso } from "@/lib/assessment";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Payments" };

type Waiting = {
  id: string; application_no: string; updated_at: string;
  businesses: { business_name: string } | null;
  profiles: { full_name: string | null } | null;
  assessments: { total_amount: number } | null;
};
type Paid = {
  id: string; or_number: string; amount_paid: number; payment_date: string;
  applications: { id: string; application_no: string; businesses: { business_name: string } | null } | null;
};

// PK-23: applications waiting for payment, and the payments recorded.
async function PaymentsContent() {
  const supabase = await createClient();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const [{ data: waitingRows }, { data: paidRows }] = await Promise.all([
    supabase.from("applications")
      .select("id, application_no, updated_at, businesses(business_name), profiles!applications_applicant_id_fkey(full_name), assessments(total_amount)")
      .eq("status", "for_payment").order("updated_at", { ascending: true }),
    supabase.from("payments")
      .select("id, or_number, amount_paid, payment_date, applications(id, application_no, businesses(business_name))")
      .order("recorded_at", { ascending: false }).limit(50),
  ]);
  const waiting = (waitingRows ?? []) as unknown as Waiting[];
  const paid = (paidRows ?? []) as unknown as Paid[];
  const sum = (rows: Paid[]) => rows.reduce((t, r) => t + Number(r.amount_paid), 0);
  const stats: [string, string][] = [
    ["Waiting for payment", String(waiting.length)],
    ["Paid today", String(paid.filter((r) => r.payment_date === today).length)],
    ["Collected today", peso(sum(paid.filter((r) => r.payment_date === today)))],
    ["Collected this month", peso(sum(paid.filter((r) => r.payment_date.slice(0, 7) === today.slice(0, 7))))],
  ];
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="Payments" subtitle="Record payments made at the City Treasurer's Office. Open an application to record its payment." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 rounded-[var(--radius-ui)] border border-line bg-surface p-4">
            <p className="text-[13px] text-ink-soft">{label}</p>
            <p className="tabular font-display text-[30px] font-medium leading-none">{value}</p>
          </div>
        ))}
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-[21px] font-semibold">Waiting for payment</h2>
        {waiting.length ? (
          <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line-strong text-[12px] text-ink-soft">
                <tr><th className={th}>Application no.</th><th className={th}>Business</th><th className={th}>Assessed</th><th className={`${th} text-right`}>Amount due</th></tr>
              </thead>
              <tbody>
                {waiting.map((a) => (
                  <tr key={a.id} className="border-t border-line first:border-t-0">
                    <td className="tabular whitespace-nowrap px-4 py-3 font-semibold"><Link href={`/admin/applications/${a.id}`} className="text-accent">{a.application_no}</Link></td>
                    <td className="px-4 py-3"><span className="font-semibold">{a.businesses?.business_name}</span><br /><span className="text-[12px] text-ink-soft">{a.profiles?.full_name}</span></td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(a.updated_at)}</td>
                    <td className="tabular whitespace-nowrap px-4 py-3 text-right">{a.assessments ? peso(Number(a.assessments.total_amount)) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-8 text-[14px] text-ink-soft">No application is waiting for payment.</p>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-[21px] font-semibold">Recorded payments</h2>
        {paid.length ? (
          <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line-strong text-[12px] text-ink-soft">
                <tr><th className={th}>OR number</th><th className={th}>Application</th><th className={th}>Paid on</th><th className={`${th} text-right`}>Amount</th></tr>
              </thead>
              <tbody>
                {paid.map((r) => (
                  <tr key={r.id} className="border-t border-line first:border-t-0">
                    <td className="tabular whitespace-nowrap px-4 py-3 font-semibold">{r.or_number}</td>
                    <td className="px-4 py-3">
                      {r.applications ? <Link href={`/admin/applications/${r.applications.id}`} className="tabular text-accent">{r.applications.application_no}</Link> : null}
                      <br /><span className="text-[12px] text-ink-soft">{r.applications?.businesses?.business_name}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.payment_date)}</td>
                    <td className="tabular whitespace-nowrap px-4 py-3 text-right">{peso(Number(r.amount_paid))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-8 text-[14px] text-ink-soft">No payments recorded yet.</p>
        )}
      </section>
    </>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageLoading title="Payments" />}>
      <PaymentsContent />
    </Suspense>
  );
}
