import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "../../../_components/page-loading";
import { PreviewContent, previewParams } from "../../../_preview/preview-page";

// Preview of a page that is not built yet: sample data, nothing works.
export function generateStaticParams() {
  return previewParams("admin");
}

export const metadata: Metadata = { title: "Preview" };

export default function PreviewPage({ params }: PageProps<"/admin/preview/[screen]">) {
  return (
    <Suspense fallback={<PageLoading title="Loading preview" />}>
      <PreviewContent area="admin" params={params} />
    </Suspense>
  );
}
