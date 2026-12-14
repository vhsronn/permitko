import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "../../../_components/page-loading";
import { PreviewContent, previewParams, previewTitle } from "../../../_preview/preview-page";

// Preview of a page that is not built yet: sample data, nothing works.
export function generateStaticParams() {
  return previewParams("owner");
}

export async function generateMetadata({ params }: PageProps<"/owner/preview/[screen]">): Promise<Metadata> {
  const { screen } = await params;
  return { title: `${previewTitle("owner", screen)} (preview)` };
}

export default function PreviewPage({ params }: PageProps<"/owner/preview/[screen]">) {
  return (
    <Suspense fallback={<PageLoading title="Loading preview" />}>
      <PreviewContent area="owner" params={params} />
    </Suspense>
  );
}
