import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { peso } from "@/lib/assessment";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";
import { copyYear } from "./actions";

export const metadata: Metadata = { title: "Fees and tax rates" };

const LABEL: Record<string, string> = {
  fixed: "Fixed amount", percent_of_gross_sales: "Business tax", percent_of_capital: "Business tax", percent_of_fees: "Percent of the other fees",
};

// PK-29: the fee rates of one year, used to assess approved applications.
async function FeesContent({ searchParams }: { searchParams: PageProps<"/admin/fees">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const thisYear = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric" }).format(new Date()));
  const year = Number(sp.year) || thisYear;
  const { data } = await supabase
    .from("fee_rates")
    .select("id, fee_name, fee_type, business_type, rate_value, min_amount, max_amount, effective_year, is_active")
    .order("is_active", { ascending: false }).order("fee_name").order("business_type", { nullsFirst: true });
  const all = data ?? [];
  const rows = all.filter((r) => r.effective_year === year);
  const years = [...new Set([...all.map((r) => r.effective_year as number), thisYear, thisYear + 1])].sort();
  const nextHasRates = all.some((r) => r.effective_year === year + 1 && r.is_active);
  const th = "px-4 py-2.5 font-medium";

  return (
    <>
      <PageHeading title="Fees and tax rates" subtitle="The rates used to compute each application's fees when it is approved.">
        <Link href={`/admin/fees/new?year=${year}`} className={buttonClass("primary", "no-underline")}>Add fee rate</Link>
      </PageHeading>
      {sp.saved ? <Alert tone="ok">The fee rate is saved. It applies to applications approved from now on.</Alert> : null}
      {sp.copied !== undefined ? <Alert tone="ok">{`${sp.copied} rates copied to ${year}.`}</Alert> : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Year" className="flex flex-wrap gap-1">
          {years.map((y) => (
            <Link key={y} href={`/admin/fees?year=${y}`} aria-current={y === year ? "page" : undefined}
              className={`rounded-[var(--radius-ui)] px-3 py-2 text-[14px] font-semibold no-underline ${y === year ? "bg-accent-soft text-accent" : "text-ink-soft hover:bg-faint"}`}>{y}</Link>
          ))}
        </nav>
        {rows.some((r) => r.is_active) && !nextHasRates ? (
          <form action={copyYear}>
            <input type="hidden" name="from" value={year} /><input type="hidden" name="to" value={year + 1} />
            <Button type="submit" kind="secondary">Copy {year} rates to {year + 1}</Button>
          </form>
        ) : null}
      </div>
      {rows.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr><th className={th}>Fee</th><th className={th}>Computed as</th><th className={th}>Business type</th><th className={`${th} text-right`}>Rate</th><th className={`${th} text-right`}>Min / max</th><th className={th}>Status</th><th className={th}><span className="sr-only">Edit</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line first:border-t-0">
                  <td className="px-4 py-3 font-semibold">{r.fee_name}</td>
                  <td className="px-4 py-3">{LABEL[r.fee_type]}</td>
                  <td className="px-4 py-3">{r.business_type ?? "Every type"}</td>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-right">{r.fee_type === "fixed" ? peso(Number(r.rate_value)) : `${Number(r.rate_value).toFixed(2)}%`}</td>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-right text-ink-soft">{r.min_amount !== null || r.max_amount !== null ? `${r.min_amount !== null ? peso(Number(r.min_amount)) : "None"} / ${r.max_amount !== null ? peso(Number(r.max_amount)) : "None"}` : "None"}</td>
                  <td className="px-4 py-3">{r.is_active ? "Active" : <span className="text-ink-soft">Off</span>}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/fees/${r.id}`} className="font-semibold text-accent">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No fee rates for {year}</p>
          <p className="mt-1 text-[14px] text-ink-soft">Applications approved in {year} can&apos;t be assessed until rates are added. Add them, or copy them from {year - 1}.</p>
          {all.some((r) => r.effective_year === year - 1 && r.is_active) ? (
            <form action={copyYear} className="mt-4">
              <input type="hidden" name="from" value={year - 1} /><input type="hidden" name="to" value={year} />
              <Button type="submit">Copy {year - 1} rates to {year}</Button>
            </form>
          ) : null}
        </div>
      )}
    </>
  );
}

export default function FeesPage(props: PageProps<"/admin/fees">) {
  return <Suspense fallback={<PageLoading title="Fees and tax rates" />}><FeesContent searchParams={props.searchParams} /></Suspense>;
}
