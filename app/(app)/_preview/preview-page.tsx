import { notFound } from "next/navigation";
import { PageHeading } from "../_components/page-heading";
import type { NavGroup } from "../_components/nav";
import { PreviewBanner } from "./kit";
import { EXTRA, SCREENS, type Area } from "./screens";

export const previewSlug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const previewParams = (area: Area) => Object.keys(SCREENS[area]).map((screen) => ({ screen }));

export function previewTitle(area: Area, screen: string) {
  return SCREENS[area][screen]?.title ?? "Preview";
}

// Sidebar items that are not built yet link to their preview screen, and the
// screens that are not sidebar pages are listed under "Previews".
export function withPreviews(area: Area, groups: NavGroup[]): NavGroup[] {
  const linked = groups.map((g) => ({
    ...g,
    items: g.items.map((item) =>
      item.href || !SCREENS[area][previewSlug(item.label)]
        ? item
        : { ...item, href: `/${area}/preview/${previewSlug(item.label)}`, preview: true },
    ),
  }));
  const extra = EXTRA[area].map((e) => ({ label: e.label, href: `/${area}/preview/${e.slug}`, preview: true }));
  return extra.length ? [...linked, { title: "Previews", items: extra }] : linked;
}

export async function PreviewContent({ area, params }: { area: Area; params: Promise<{ screen: string }> }) {
  const { screen } = await params;
  const s = SCREENS[area][screen];
  if (!s) notFound();
  return (
    <>
      <PreviewBanner plannedFor={s.plannedFor} />
      <PageHeading title={s.title} subtitle={s.subtitle}>{s.actions}</PageHeading>
      {s.body()}
    </>
  );
}
