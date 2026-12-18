import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Reviewing offices" };

type Office = { id: string; office_name: string; business_types: string[]; is_active: boolean };

async function OfficesContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviewing_offices")
    .select("id, office_name, business_types, is_active")
    .order("is_active", { ascending: false })
    .order("office_name");
  const offices = (data ?? []) as Office[];

  return (
    <>
      <PageHeading title="Reviewing offices" subtitle="Offices that inspect applications before a permit is released.">
        <Link href="/admin/offices/new" className={buttonClass("primary", "no-underline")}>Add office</Link>
      </PageHeading>
      {offices.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr>
                <th className="px-4 py-2.5 font-medium">Office name</th>
                <th className="px-4 py-2.5 font-medium">Business types</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {offices.map((o) => (
                <tr key={o.id} className="border-t border-line first:border-t-0">
                  <td className="px-4 py-3 font-semibold">{o.office_name}</td>
                  <td className="px-4 py-3">{o.business_types.length ? o.business_types.join(", ") : "All business types"}</td>
                  <td className="px-4 py-3">{o.is_active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/offices/${o.id}`} className="font-semibold text-accent">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No reviewing offices yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Add an office so applications can be forwarded for inspection.</p>
        </div>
      )}
    </>
  );
}

export default function OfficesPage() {
  return (
    <Suspense fallback={<PageLoading title="Reviewing offices" />}>
      <OfficesContent />
    </Suspense>
  );
}
