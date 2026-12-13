import { Suspense } from "react";
import { RoleShell, ShellFallback } from "../_components/app-shell";

export default function Layout({ children }: LayoutProps<"/owner">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <RoleShell role="business_owner">{children}</RoleShell>
    </Suspense>
  );
}
