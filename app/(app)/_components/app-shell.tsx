import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, ROLE_LABEL, type Role } from "@/lib/types";
import { signOut } from "../../(auth)/actions";
import { Nav, type NavGroup } from "./nav";
import { withPreviews } from "../_preview/preview-page";
import type { Area } from "../_preview/screens";

const NAV: Record<Role, NavGroup[]> = {
  business_owner: [{ items: [
    { label: "Dashboard", href: "/owner" },
    { label: "My businesses", href: "/owner/businesses" }, { label: "Applications", href: "/owner/applications" },
    { label: "Notifications", href: "/owner/notifications" }, { label: "Payments", href: "/owner/payments" }, { label: "Permits", href: "/owner/permits" },
  ] }],
  bplo_admin: [
    { items: [
      { label: "Application queue", href: "/admin" },
      { label: "Payments", href: "/admin/payments" }, { label: "Released permits", href: "/admin/permits" }, { label: "Business records" }, { label: "Reports", href: "/admin/reports" },
    ] },
    { title: "Settings", items: [
      { label: "User accounts", href: "/admin/users" }, { label: "Required documents", href: "/admin/requirements" }, { label: "Fees and tax rates", href: "/admin/fees" },
      { label: "Reviewing offices", href: "/admin/offices" }, { label: "Activity log", href: "/admin/activity-log" },
    ] },
  ],
  office_staff: [{ items: [
    { label: "Assigned inspections", href: "/office" }, { label: "Completed inspections", href: "/office/completed" },
  ] }],
};

// PK-20: the owner's unread notifications, shown as a count in the sidebar.
async function unreadCount() {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false);
  return count ?? 0;
}

function withUnread(groups: NavGroup[], unread: number): NavGroup[] {
  return groups.map((g) => ({ ...g, items: g.items.map((i) => (i.label === "Notifications" ? { ...i, badge: unread } : i)) }));
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}

// The sidebar and top bar from the Figma screens. Checks the role first:
// a user with another role is sent to their own home page.
export async function RoleShell({ role, children }: { role: Role; children: ReactNode }) {
  const profile = await requireRole(role);
  const unread = role === "business_owner" ? await unreadCount() : 0;
  const subtitle = profile.role === "office_staff" && profile.officeName
    ? `${profile.officeName} inspector`
    : ROLE_LABEL[profile.role];

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex flex-col justify-between gap-8 border-b print:hidden border-line bg-sidebar p-5 md:sticky md:top-0 md:h-dvh md:w-[232px] md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-1.5">
            <Logo />
            <p className="text-[12px] text-ink-soft">Cabuyao City BPLO</p>
          </div>
          <Nav groups={withUnread(withPreviews(ROLE_HOME[role].slice(1) as Area, NAV[role]), unread)} />
        </div>
        <div className="flex flex-col gap-0.5 text-[12px]">
          <p className="text-[13px] font-semibold text-ink">{profile.fullName || profile.email}</p>
          <p className="text-ink-soft">{subtitle}</p>
          <form action={signOut}>
            <button type="submit" className="mt-1 font-medium text-ink-soft underline-offset-2 hover:text-ink hover:underline">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 border-b print:hidden border-line bg-surface px-6 py-3.5 md:px-8">
          <ThemeToggle />
          <span aria-label={profile.fullName} className="grid size-8 place-items-center rounded-full bg-accent-soft text-[12px] font-bold text-accent">
            {initials(profile.fullName || profile.email)}
          </span>
        </header>
        <main className="flex flex-col gap-6 px-6 py-7 md:px-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}

export function ShellFallback() {
  return (
    <div className="flex min-h-dvh" aria-busy="true">
      <div className="hidden w-[232px] border-r border-line bg-sidebar md:block" />
      <div className="flex-1 p-8 text-[14px] text-ink-soft">Loading…</div>
    </div>
  );
}
