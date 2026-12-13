import type { Metadata } from "next";
import { AuthTabs } from "../auth-tabs";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-6">
      <AuthTabs active="register" />
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[28px] font-medium leading-tight">Create your account</h2>
        <p className="text-[14px] text-ink-soft">For business owners applying for a new permit or a renewal.</p>
      </div>
      <RegisterForm />
    </div>
  );
}
