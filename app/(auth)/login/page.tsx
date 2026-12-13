import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabs } from "../auth-tabs";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-6">
      <AuthTabs active="login" />
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[28px] font-medium leading-tight">Welcome back</h2>
        <p className="text-[14px] text-ink-soft">Sign in with the email you registered.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
