import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { FeeForm } from "../fee-form";

export const metadata: Metadata = { title: "Edit fee rate" };

async function EditFee({ params }: { params: PageProps<"/admin/fees/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: fee }, { data: all }] = await Promise.all([
    supabase.from("fee_rates").select("id, fee_name, fee_type, business_type, rate_value, min_amount, max_amount, effective_year, is_active").eq("id", id).maybeSingle(),
    supabase.from("fee_rates").select("fee_name"),
  ]);
  if (!fee) notFound();
  const s = (n: number | null) => (n === null ? "" : String(Number(n)));
  return (
    <>
      <PageHeading title={fee.fee_name} subtitle={`Fee rate for ${fee.effective_year}`} />
      <FeeForm
        year={fee.effective_year} feeNames={[...new Set((all ?? []).map((r) => r.fee_name as string))].sort()}
        fee={{ id: fee.id, fee_name: fee.fee_name, fee_type: fee.fee_type, business_type: fee.business_type ?? "", rate_value: s(fee.rate_value), min_amount: s(fee.min_amount), max_amount: s(fee.max_amount), effective_year: String(fee.effective_year), is_active: fee.is_active }}
      />
    </>
  );
}

export default function EditFeePage(props: PageProps<"/admin/fees/[id]">) {
  return <Suspense fallback={<PageLoading title="Edit fee rate" />}><EditFee params={props.params} /></Suspense>;
}
