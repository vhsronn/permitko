import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";
import { APP_ROW_COLUMNS, ApplicationsTable, type AppRow } from "./applications-table";

export const metadata: Metadata = { title: "Applications" };

async function ApplicationsContent() {
  const supabase = await createClient();
  const { data } = await supabase.from("applications").select(APP_ROW_COLUMNS).order("created_at", { ascending: false });
  const apps = (data ?? []) as unknown as AppRow[];
  return (
    <>
      <PageHeading title="Applications" subtitle="Your new and renewal permit applications.">
        <Link href="/owner/applications/new" className={buttonClass("primary", "no-underline")}>Apply for a permit</Link>
      </PageHeading>
      {apps.length ? <ApplicationsTable apps={apps} /> : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No applications yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Apply for a permit for one of your businesses to get started.</p>
        </div>
      )}
    </>
  );
}

export default function ApplicationsPage() {
  return <Suspense fallback={<PageLoading title="Applications" />}><ApplicationsContent /></Suspense>;
}
