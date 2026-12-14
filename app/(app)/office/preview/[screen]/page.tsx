import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "../../../_components/page-loading";
import { PreviewContent, previewParams, previewTitle } from "../../../_preview/preview-page";

// Preview of a page that is not built yet: sample data, nothing works.
export function generateStaticParams() {
  return previewParams("office");
}

export async function generateMetadata({ params }: PageProps<"/office/preview/[screen]">): Promise<Metadata> {
  const { screen } = await params;
  return { title: `${previewTitle("office", screen)} (preview)` };
}

export default function PreviewPage({ params }: PageProps<"/office/preview/[screen]">) {
  return (
    <Suspense fallback={<PageLoading title="Loading preview" />}>
      <PreviewContent area="office" params={params} />
    </Suspense>
  );
}
