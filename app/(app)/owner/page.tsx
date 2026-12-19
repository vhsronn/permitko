import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth";
import { greeting } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../_components/page-heading";
import { APP_ROW_COLUMNS, ApplicationsTable, type AppRow } from "./applications/applications-table";
import { PageLoading } from "../_components/page-loading";

export const metadata: Metadata = { title: "Dashboard" };

async function OwnerHomeContent() {
  const profile = await getCurrentProfile();
  if (!profile) return null; // signed out or deactivated: the layout redirects
  const supabase = await createClient();
  const { data: apps } = await supabase
    .from("applications")
    .select(APP_ROW_COLUMNS)
    .order("created_at", { ascending: false });
  const firstName = profile.fullName.split(" ")[0] || "there";
  const now = new Date();

  return (
    <>
      <PageHeading title={`${greeting(now)}, ${firstName}`} subtitle="Your permit applications and their status.">
        <Link href="/owner/applications/new" className={buttonClass("primary", "no-underline")}>Apply for a permit</Link>
      </PageHeading>
      <section className="flex flex-col gap-3">
        <h2 className="text-[21px] font-semibold">Applications</h2>
        {apps && apps.length > 0 ? (
          <ApplicationsTable apps={apps as unknown as AppRow[]} />
        ) : (
          <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
            <p className="font-display text-[19px] font-semibold">No applications yet</p>
            <p className="mt-1 max-w-[56ch] text-[14px] text-ink-soft">
              Add your business, then apply for its permit. Your applications and their status will show here.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

export default function OwnerHome() {
  return (
    <Suspense fallback={<PageLoading title="Dashboard" />}>
      <OwnerHomeContent />
    </Suspense>
  );
}
