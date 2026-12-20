import { Suspense } from "react";
import { RoleShell, ShellFallback } from "../_components/app-shell";

export default function Layout({ children }: LayoutProps<"/office">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <RoleShell role="office_staff">{children}</RoleShell>
    </Suspense>
  );
}
