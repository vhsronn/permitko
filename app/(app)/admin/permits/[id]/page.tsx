import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentView } from "../../../_components/document-view";
import { PageLoading } from "../../../_components/page-loading";

export const metadata: Metadata = { title: "Business permit" };

export default function Page({ params }: PageProps<"/admin/permits/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Business permit" />}>
      <DocumentView kind="permit" params={params} back={{ href: "/admin/permits", label: "Released permits" }} />
    </Suspense>
  );
}
