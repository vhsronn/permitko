import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { UserForm, type Office } from "../user-form";

export const metadata: Metadata = { title: "Add staff account" };

async function NewUser() {
  const supabase = await createClient();
  const { data } = await supabase.from("reviewing_offices").select("id, office_name").eq("is_active", true).order("office_name");
  return (
    <>
      <PageHeading title="Add staff account" subtitle="For BPLO admins and reviewing office staff. The person confirms their email, then signs in with the temporary password." />
      <UserForm offices={(data ?? []) as Office[]} />
    </>
  );
}

export default function NewUserPage() {
  return <Suspense fallback={<PageLoading title="Add staff account" />}><NewUser /></Suspense>;
}
