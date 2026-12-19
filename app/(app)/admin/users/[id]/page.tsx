import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { UserForm, type Office } from "../user-form";

export const metadata: Metadata = { title: "Edit account" };

type AdminUser = { id: string; email: string; full_name: string | null; role: string; office_id: string | null; position: string | null; is_active: boolean };

async function EditUser({ params }: { params: PageProps<"/admin/users/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: users }, { data: offices }, me] = await Promise.all([
    supabase.rpc("admin_users"),
    supabase.from("reviewing_offices").select("id, office_name").order("office_name"),
    getCurrentProfile(),
  ]);
  const user = ((users ?? []) as AdminUser[]).find((u) => u.id === id);
  if (!user) notFound();
  return (
    <>
      <PageHeading title={user.full_name || user.email} subtitle={user.email} />
      <UserForm
        offices={(offices ?? []) as Office[]} isSelf={me?.id === user.id}
        user={{ id: user.id, email: user.email, full_name: user.full_name ?? "", role: user.role, office_id: user.office_id ?? "", position: user.position ?? "", is_active: user.is_active }}
      />
    </>
  );
}

export default function EditUserPage(props: PageProps<"/admin/users/[id]">) {
  return <Suspense fallback={<PageLoading title="Edit account" />}><EditUser params={props.params} /></Suspense>;
}
