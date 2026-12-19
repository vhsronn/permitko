import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { peso } from "@/lib/assessment";
import { formatDate, statusLabel } from "@/lib/format";
import { getReport, reportRange, STATUS_ORDER, type Row } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Reports" };

const th = "px-4 py-2.5 font-medium";
const card = "flex flex-col gap-1 rounded-[var(--radius-ui)] border border-line bg-surface p-4";

function CountTable({ title, first, rows }: { title: string; first: string; rows: Row[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[19px] font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line-strong text-[12px] text-ink-soft"><tr><th className={th}>{first}</th><th className={`${th} text-right`}>Applications</th><th className={`${th} text-right`}>Permits released</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-line first:border-t-0"><td className="px-4 py-3">{r.name}</td><td className="tabular px-4 py-3 text-right">{r.applications}</td><td className="tabular px-4 py-3 text-right">{r.released}</td></tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={3} className="px-4 py-6 text-center text-ink-soft">No applications in this period.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// PK-32: applications by status, businesses by type and barangay,
// collections and processing time, for a date range.
async function ReportsContent({ searchParams }: { searchParams: PageProps<"/admin/reports">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { from, to, today } = reportRange(sp);
  const { report, error } = await getReport(supabase, from, to);
  const quick: [string, string, string][] = [
    ["This month", `${today.slice(0, 7)}-01`, today],
    ["This year", `${today.slice(0, 4)}-01-01`, today],
  ];
  const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";

  return (
    <>
      <PageHeading title="Reports" subtitle={`Applications, businesses, collections and processing time, ${formatDate(from)} to ${formatDate(to)}.`}>
        {report ? <a href={`/admin/reports/pdf?from=${from}&to=${to}`} className={buttonClass("primary", "no-underline")}>Export PDF</a> : null}
      </PageHeading>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5"><label htmlFor="from" className="text-[13px] font-medium">From</label><input id="from" name="from" type="date" defaultValue={from} max={today} className={control} /></div>
        <div className="flex flex-col gap-1.5"><label htmlFor="to" className="text-[13px] font-medium">To</label><input id="to" name="to" type="date" defaultValue={to} max={today} className={control} /></div>
        <Button type="submit" kind="secondary">Show report</Button>
        {quick.map(([label, f, t]) => <Link key={label} href={`/admin/reports?from=${f}&to=${t}`} className="px-2 py-2.5 text-[14px] font-semibold text-accent">{label}</Link>)}
      </form>
      {error ? <Alert tone="bad">{error}</Alert> : null}
      {report ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className={card}><p className="text-[13px] text-ink-soft">Applications received</p><p className="tabular font-display text-[30px] font-medium leading-none">{report.received}</p><p className="text-[12px] text-ink-soft">{report.new} new, {report.renewal} renewal</p></div>
            <div className={card}><p className="text-[13px] text-ink-soft">Permits released</p><p className="tabular font-display text-[30px] font-medium leading-none">{report.processing.released}</p></div>
            <div className={card}><p className="text-[13px] text-ink-soft">Collections</p><p className="tabular font-display text-[30px] font-medium leading-none">{peso(Number(report.collections.total))}</p><p className="text-[12px] text-ink-soft">{report.collections.payments} payments</p></div>
            <div className={card}><p className="text-[13px] text-ink-soft">Average days to release</p><p className="tabular font-display text-[30px] font-medium leading-none">{report.processing.average_days ?? "None"}</p>{report.processing.released ? <p className="text-[12px] text-ink-soft">Fastest {report.processing.fastest_days}, slowest {report.processing.slowest_days}</p> : null}</div>
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="text-[19px] font-semibold">Applications by status</h2>
            <p className="-mt-2 text-[13px] text-ink-soft">Applications first submitted in this period, by where they are now.</p>
            <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-line-strong text-[12px] text-ink-soft"><tr><th className={th}>Status</th><th className={`${th} text-right`}>Applications</th></tr></thead>
                <tbody>
                  {STATUS_ORDER.map((s) => (
                    <tr key={s} className="border-t border-line first:border-t-0"><td className="px-4 py-3">{statusLabel(s)}</td><td className="tabular px-4 py-3 text-right">{report.by_status[s] ?? 0}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div className="grid gap-6 lg:grid-cols-2">
            <CountTable title="By business type" first="Business type" rows={report.by_type} />
            <CountTable title="By barangay" first="Barangay" rows={report.by_barangay} />
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="text-[19px] font-semibold">Collections by business type</h2>
            <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-line-strong text-[12px] text-ink-soft"><tr><th className={th}>Business type</th><th className={`${th} text-right`}>Payments</th><th className={`${th} text-right`}>Amount</th></tr></thead>
                <tbody>
                  {report.collections.by_type.map((r) => (
                    <tr key={r.name} className="border-t border-line first:border-t-0"><td className="px-4 py-3">{r.name}</td><td className="tabular px-4 py-3 text-right">{r.payments}</td><td className="tabular px-4 py-3 text-right">{peso(Number(r.amount))}</td></tr>
                  ))}
                  {report.collections.by_type.length === 0 ? <tr><td colSpan={3} className="px-4 py-6 text-center text-ink-soft">No payments in this period.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}

export default function ReportsPage(props: PageProps<"/admin/reports">) {
  return <Suspense fallback={<PageLoading title="Reports" />}><ReportsContent searchParams={props.searchParams} /></Suspense>;
}
