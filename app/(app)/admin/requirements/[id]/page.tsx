import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { RequirementForm, type RequirementValues } from "../requirement-form";

export const metadata: Metadata = { title: "Edit document" };

async function EditRequirement({ params }: { params: PageProps<"/admin/requirements/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("requirements")
    .select("id, name, description, applies_to, business_types, is_required, is_active")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const requirement = data as RequirementValues;
  return (
    <>
      <PageHeading title={requirement.name} subtitle="Edit the required document. Turn it off instead of deleting it." />
      <RequirementForm requirement={requirement} />
    </>
  );
}

export default function EditRequirementPage(props: PageProps<"/admin/requirements/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Edit document" />}>
      <EditRequirement params={props.params} />
    </Suspense>
  );
}
