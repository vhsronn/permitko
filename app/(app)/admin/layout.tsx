import { Suspense } from "react";
import { RoleShell, ShellFallback } from "../_components/app-shell";

export default function Layout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <RoleShell role="bplo_admin">{children}</RoleShell>
    </Suspense>
  );
}
