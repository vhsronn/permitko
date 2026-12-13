import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { BUSINESS_COLUMNS, IN_REVIEW, type Business } from "@/lib/businesses";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { BusinessForm } from "../business-form";

export const metadata: Metadata = { title: "Edit business" };

async function EditBusiness({ params }: { params: PageProps<"/owner/businesses/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("businesses").select(BUSINESS_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const { data: busy } = await supabase.from("applications").select("application_no").eq("business_id", id).in("status", IN_REVIEW).limit(1);
  const locked = Boolean(busy && busy.length);
  const business = data as Business;
  return (
    <>
      <PageHeading title={business.business_name} subtitle="Edit the business profile." />
      {locked ? (
        <Alert tone="info" title="This business is locked while it is being reviewed.">
          Application {busy![0].application_no} is with the BPLO. You can edit the details again after the permit is released or the application is returned.
        </Alert>
      ) : null}
      <BusinessForm business={business} locked={locked} />
    </>
  );
}

export default function EditBusinessPage(props: PageProps<"/owner/businesses/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Edit business" />}>
      <EditBusiness params={props.params} />
    </Suspense>
  );
}
