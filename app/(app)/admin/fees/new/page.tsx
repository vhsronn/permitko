import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { FeeForm } from "../fee-form";

export const metadata: Metadata = { title: "Add fee rate" };

async function NewFee({ searchParams }: { searchParams: PageProps<"/admin/fees/new">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const year = Number(sp.year) || Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric" }).format(new Date()));
  const { data } = await supabase.from("fee_rates").select("fee_name");
  const names = [...new Set((data ?? []).map((r) => r.fee_name as string))].sort();
  return (
    <>
      <PageHeading title="Add fee rate" subtitle="Rates apply to applications approved in their year." />
      <FeeForm year={year} feeNames={names} />
    </>
  );
}

export default function NewFeePage(props: PageProps<"/admin/fees/new">) {
  return <Suspense fallback={<PageLoading title="Add fee rate" />}><NewFee searchParams={props.searchParams} /></Suspense>;
}
