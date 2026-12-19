import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentView } from "../../../_components/document-view";
import { PageLoading } from "../../../_components/page-loading";

export const metadata: Metadata = { title: "Payment receipt" };

export default function Page({ params }: PageProps<"/owner/receipts/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Payment receipt" />}>
      <DocumentView kind="receipt" params={params} back={{ href: "/owner/payments", label: "Payments" }} />
    </Suspense>
  );
}
