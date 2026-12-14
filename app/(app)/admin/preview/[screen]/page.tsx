import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "../../../_components/page-loading";
import { PreviewContent, previewParams, previewTitle } from "../../../_preview/preview-page";

// Preview of a page that is not built yet: sample data, nothing works.
export function generateStaticParams() {
  return previewParams("admin");
}

export async function generateMetadata({ params }: PageProps<"/admin/preview/[screen]">): Promise<Metadata> {
  const { screen } = await params;
  return { title: `${previewTitle("admin", screen)} (preview)` };
}

export default function PreviewPage({ params }: PageProps<"/admin/preview/[screen]">) {
  return (
    <Suspense fallback={<PageLoading title="Loading preview" />}>
      <PreviewContent area="admin" params={params} />
    </Suspense>
  );
}
