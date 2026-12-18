import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Required documents" };

type Requirement = {
  id: string; name: string; description: string | null; applies_to: string[]; business_types: string[]; is_required: boolean; is_active: boolean;
};

function appliesTo(types: string[]) {
  const isNew = types.includes("new");
  const renewal = types.includes("renewal");
  return isNew && renewal ? "New and renewal" : isNew ? "New only" : renewal ? "Renewal only" : "None";
}

async function RequirementsContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("requirements")
    .select("id, name, description, applies_to, business_types, is_required, is_active")
    .order("is_active", { ascending: false })
    .order("name");
  const items = (data ?? []) as Requirement[];

  return (
    <>
      <PageHeading title="Required documents" subtitle="Documents a business owner must upload with an application.">
        <Link href="/admin/requirements/new" className={buttonClass("primary", "no-underline")}>Add document</Link>
      </PageHeading>
      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr>
                <th className="px-4 py-2.5 font-medium">Document</th>
                <th className="px-4 py-2.5 font-medium">Applies to</th>
                <th className="px-4 py-2.5 font-medium">Business types</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-line first:border-t-0">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{r.name}</span>
                    {r.description ? <><br /><span className="text-[12px] text-ink-soft">{r.description}</span></> : null}
                  </td>
                  <td className="px-4 py-3">{appliesTo(r.applies_to)}</td>
                  <td className="px-4 py-3">{r.business_types.length ? r.business_types.join(", ") : "All business types"}</td>
                  <td className="px-4 py-3">{r.is_required ? "Required" : "Optional"}</td>
                  <td className="px-4 py-3">{r.is_active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/requirements/${r.id}`} className="font-semibold text-accent">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No required documents yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Add the documents owners must upload with an application.</p>
        </div>
      )}
    </>
  );
}

export default function RequirementsPage() {
  return (
    <Suspense fallback={<PageLoading title="Required documents" />}>
      <RequirementsContent />
    </Suspense>
  );
}
