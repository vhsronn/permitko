"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

// PK-33: on a phone the sidebar folds into a Menu button, so each page starts
// with its content instead of the full list of links. From tablet width up
// the sidebar is always shown.
export function MobileMenu({ brand, unread, children }: { brand: ReactNode; unread: number; children: ReactNode }) {
  // Remember the page the menu was opened on, so it closes after navigating.
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        {brand}
        <button
          type="button" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpenOn(open ? null : path)}
          className="flex items-center gap-2 rounded-[var(--radius-ui)] border border-line-control bg-surface px-3 py-2 text-[14px] font-semibold md:hidden"
        >
          {open ? "Close" : "Menu"}
          {!open && unread ? <span className="tabular min-w-5 rounded-full bg-accent px-1.5 text-center text-[11px] font-bold text-on-accent">{unread}</span> : null}
        </button>
      </div>
      <div id="main-menu" className={`${open ? "flex" : "hidden"} flex-1 flex-col justify-between gap-8 md:flex`}>{children}</div>
    </>
  );
}
