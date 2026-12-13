"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

// Switches between light and dark mode and remembers the choice on this device.
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme>(subscribe, current, () => "light");
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem("permitko-theme", next); } catch {}
      }}
      className="rounded-[var(--radius-ui)] border border-line-control px-3 py-1.5 text-[13px] font-medium text-ink-soft transition-colors duration-150 hover:text-ink"
    >
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}

// Runs before the page paints so the saved or system theme shows without a flash.
export const themeScript = `(function(){try{var t=localStorage.getItem("permitko-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;
