import Link from "next/link";

export function AuthTabs({ active }: { active: "login" | "register" }) {
  const tab = (href: string, label: string, on: boolean) => (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`-mb-px border-b-2 pb-2.5 text-[14px] no-underline ${on ? "border-accent font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Account" className="flex gap-6 border-b border-line">
      {tab("/login", "Sign in", active === "login")}
      {tab("/register", "Create account", active === "register")}
    </nav>
  );
}
