import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth";
import { BUSINESS_COLUMNS, type Business } from "@/lib/businesses";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";
import { OwnerDetailsForm } from "./owner-details-form";

export const metadata: Metadata = { title: "My businesses" };

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });

async function BusinessesContent({ searchParams }: { searchParams: PageProps<"/owner/businesses">["searchParams"] }) {
  const { saved } = await searchParams;
  const profile = await getCurrentProfile();
  if (!profile) return null; // signed out or deactivated: the layout redirects
  const supabase = await createClient();
  const [{ data: businesses }, { data: me }] = await Promise.all([
    supabase.from("businesses").select(BUSINESS_COLUMNS).order("created_at"),
    supabase.from("profiles").select("full_name, contact_number, address, valid_id_type, valid_id_number").eq("id", profile.id).single(),
  ]);
  const list = (businesses ?? []) as Business[];

  return (
    <>
      <PageHeading title="My businesses" subtitle="Each permit application is for one of your businesses.">
        <Link href="/owner/businesses/new" className={buttonClass("primary", "no-underline")}>Add a business</Link>
      </PageHeading>
      {saved ? <Alert tone="ok">The business is saved.</Alert> : null}
      {list.length ? (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
          {list.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <p className="text-[15px] font-semibold">{b.business_name}</p>
                <p className="text-[13px] text-ink-soft">
                  {b.business_type}{b.line_of_business ? `, ${b.line_of_business.toLowerCase()}` : ""}, Brgy. {b.barangay}
                  {b.capital_investment !== null ? `. Capital ${peso.format(b.capital_investment)}` : ""}
                </p>
              </div>
              <Link href={`/owner/businesses/${b.id}`} className={buttonClass("secondary", "no-underline")}>Edit</Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">Add your first business</p>
          <p className="mt-1 max-w-[56ch] text-[14px] text-ink-soft">You need a business profile before you can apply for its permit.</p>
        </div>
      )}
      <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-[19px] font-semibold">Owner details</h2>
          <p className="text-[13px] text-ink-soft">Printed on your permit. Bring the same valid ID when you pay at City Hall.</p>
        </div>
        <OwnerDetailsForm
          details={{
            full_name: me?.full_name ?? "", contact_number: me?.contact_number ?? "", address: me?.address ?? "",
            valid_id_type: me?.valid_id_type ?? "", valid_id_number: me?.valid_id_number ?? "",
          }}
        />
      </section>
    </>
  );
}

export default function BusinessesPage(props: PageProps<"/owner/businesses">) {
  return (
    <Suspense fallback={<PageLoading title="My businesses" />}>
      <BusinessesContent searchParams={props.searchParams} />
    </Suspense>
  );
}
