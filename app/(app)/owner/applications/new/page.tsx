import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { StartForm } from "./start-form";

export const metadata: Metadata = { title: "Apply for a permit" };

async function NewApplication({ searchParams }: { searchParams: PageProps<"/owner/applications/new">["searchParams"] }) {
  const { business } = await searchParams;
  const supabase = await createClient();
  const [{ data: businesses }, { data: permits }] = await Promise.all([
    supabase.from("businesses").select("id, business_name, business_type, barangay").order("created_at"),
    supabase.from("permits").select("business_id"),
  ]);
  const withPermit = new Set((permits ?? []).map((p) => p.business_id));
  const options = (businesses ?? []).map((b) => ({
    id: b.id, name: b.business_name, detail: `${b.business_type}, Brgy. ${b.barangay}`, hasPermit: withPermit.has(b.id),
  }));
  return (
    <>
      <PageHeading title="Apply for a business permit" subtitle="Choose the business and the type of application. You can save it as a draft and finish later." />
      {options.length ? (
        <StartForm businesses={options} preselect={typeof business === "string" ? business : undefined} />
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <div>
            <p className="font-display text-[19px] font-semibold">Add your business first</p>
            <p className="mt-1 text-[14px] text-ink-soft">An application is always for one of your businesses.</p>
          </div>
          <Link href="/owner/businesses/new" className={buttonClass("primary", "no-underline")}>Add a business</Link>
        </div>
      )}
    </>
  );
}

export default function NewApplicationPage(props: PageProps<"/owner/applications/new">) {
  return <Suspense fallback={<PageLoading title="Apply for a business permit" />}><NewApplication searchParams={props.searchParams} /></Suspense>;
}
