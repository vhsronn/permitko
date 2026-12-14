"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { label: string; href?: string; preview?: boolean; badge?: number };
export type NavGroup = { title?: string; items: NavItem[] };

// Pages without an href are planned for a later sprint and shown as not yet available.
// Pages marked preview open a screen with sample data that does not work yet.
export function Nav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {groups.map((g, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {g.title ? <p className="px-3 pb-1 text-[12px] font-medium text-ink-soft">{g.title}</p> : null}
          {g.items.map((item) => {
            if (!item.href) {
              return (
                <span key={item.label} aria-disabled="true" title="Coming in a later sprint" className="flex items-center justify-between rounded-[var(--radius-ui)] px-3 py-2 text-[14px] text-muted">
                  {item.label}
                  <span className="text-[11px]">Soon</span>
                </span>
              );
            }
            const active = path === item.href || (item.href !== "/owner" && item.href !== "/admin" && item.href !== "/office" && path.startsWith(item.href + "/"));
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-2 rounded-[var(--radius-ui)] px-3 py-2 text-[14px] no-underline transition-colors duration-150 ${active ? "bg-accent-soft font-semibold text-accent" : "text-ink-nav hover:bg-faint hover:text-ink"}`}
              >
                {item.label}
                {item.badge ? <span className="tabular min-w-5 rounded-full bg-accent px-1.5 py-px text-center text-[11px] font-bold text-on-accent" aria-label={`${item.badge} unread`}>{item.badge}</span> : null}
                {item.preview ? <span title="Preview: sample data, not working yet" className="size-2 shrink-0 rounded-full border border-dashed border-muted"><span className="sr-only">(preview)</span></span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
