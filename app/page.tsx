import { LogoStacked } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { isSupabaseConfigured } from "@/lib/env";

// Temporary start page for PK-02: confirms the project runs and shows whether
// Supabase is connected. The sign-in page replaces it in PK-05 and PK-06.
export default function Home() {
  const connected = isSupabaseConfigured();
  return (
    <main className="mx-auto flex min-h-dvh max-w-[62ch] flex-col items-center justify-center gap-10 px-6 py-16 text-center">
      <LogoStacked />
      <div className="flex flex-col gap-3">
        <h1 className="text-[34px] font-medium leading-[1.1]">The project is set up.</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Next.js, Supabase and the PermitKo design tokens are in place. Sign-in and registration come next.
        </p>
      </div>
      <p
        className={`rounded-[var(--radius-ui)] px-3 py-1.5 text-[13px] font-semibold ${connected ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn"}`}
      >
        {connected ? "Supabase is connected" : "Supabase is not connected yet: copy .env.example to .env.local"}
      </p>
      <ThemeToggle />
    </main>
  );
}
