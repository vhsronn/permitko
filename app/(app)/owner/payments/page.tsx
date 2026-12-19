import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AssessmentTable } from "@/components/assessment-table";
import { StatusChip } from "@/components/ui/status-chip";
import { peso, toAssessment } from "@/lib/assessment";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";
import { HowToPay } from "./how-to-pay";

export const metadata: Metadata = { title: "Fees and payment" };

type Row = {
  id: string; application_no: string; application_type: string; status: string;
  businesses: { business_name: string } | null;
  assessments: { breakdown: unknown; total_amount: number; computed_at: string } | null;
  payments: { or_number: string; payment_date: string; receipts: { id: string; receipt_no: string } | null } | null;
};

// PK-22: the owner's assessed fees, with the breakdown, total and how to pay.
async function PaymentsContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, application_no, application_type, status, businesses(business_name), assessments(breakdown, total_amount, computed_at), payments(or_number, payment_date, receipts(id, receipt_no))")
    .in("status", ["for_payment", "paid", "released"])
    .order("updated_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];
  const due = rows.filter((r) => r.status === "for_payment");
  const done = rows.filter((r) => r.status !== "for_payment");

  return (
    <>
      <PageHeading title="Fees and payment" subtitle="Fees assessed after your application is approved, and how to pay them." />
      {due.length ? due.map((r) => {
        const a = toAssessment(r.assessments);
        return (
          <section key={r.id} className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-[19px] font-semibold">
                  <Link href={`/owner/applications/${r.id}`} className="tabular text-accent">{r.application_no}</Link> · {r.businesses?.business_name}
                </h2>
                <p className="text-[13px] text-ink-soft">{r.application_type === "new" ? "New business permit" : "Permit renewal"}{a ? `, assessed ${formatDate(a.computedAt)}` : ""}</p>
              </div>
              <StatusChip status={r.status} />
            </div>
            {a ? <AssessmentTable assessment={a} /> : null}
            <div className="flex flex-col gap-2">
              <h3 className="text-[15px] font-semibold">How to pay</h3>
              <HowToPay applicationNo={r.application_no} />
            </div>
          </section>
        );
      }) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">Nothing to pay right now</p>
          <p className="mt-1 max-w-[60ch] text-[14px] text-ink-soft">When the BPLO approves an application, its fees appear here with the total to pay at the City Treasurer&apos;s Office.</p>
        </div>
      )}
      {done.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[21px] font-semibold">Paid</h2>
          <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex flex-col gap-0.5">
                  <Link href={`/owner/applications/${r.id}`} className="font-semibold text-accent"><span className="tabular">{r.application_no}</span> · {r.businesses?.business_name}</Link>
                  {r.payments ? <span className="text-[12px] text-ink-soft">Paid {formatDate(r.payments.payment_date)} · OR {r.payments.or_number}{r.payments.receipts ? ` · Receipt ${r.payments.receipts.receipt_no}` : ""}</span> : null}
                </div>
                <span className="flex items-center gap-4">
                  <span className="tabular text-[14px]">{r.assessments ? peso(toAssessment(r.assessments)!.total) : ""}</span>
                  {r.payments?.receipts ? <Link href={`/owner/receipts/${r.payments.receipts.id}`} className="text-[14px] font-semibold text-accent">View receipt</Link> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageLoading title="Fees and payment" />}>
      <PaymentsContent />
    </Suspense>
  );
}
