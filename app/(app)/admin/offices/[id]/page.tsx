import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { OfficeForm, type OfficeValues } from "../office-form";

export const metadata: Metadata = { title: "Edit office" };

async function EditOffice({ params }: { params: PageProps<"/admin/offices/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviewing_offices")
    .select("id, office_name, business_types, is_active")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const office = data as OfficeValues;
  return (
    <>
      <PageHeading title={office.office_name} subtitle="Edit the reviewing office. Turn it off instead of deleting it." />
      <OfficeForm office={office} />
    </>
  );
}

export default function EditOfficePage(props: PageProps<"/admin/offices/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Edit office" />}>
      <EditOffice params={props.params} />
    </Suspense>
  );
}
