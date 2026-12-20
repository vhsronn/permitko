"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { register, type FormState } from "../actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, {});

  if (state.done) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="ok" title="Check your email.">
          We sent a confirmation link to <strong>{state.values?.email}</strong>. Open it to activate your account, then sign in.
        </Alert>
        <p className="text-[13px] text-ink-soft">
          No email after a few minutes? Check your spam folder. <Link href="/login" className="font-semibold text-accent">Go to sign in</Link>
        </p>
      </div>
    );
  }

  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={v.fullName} error={e.fullName} />
      <Field label="Email address" name="email" type="email" autoComplete="email" required defaultValue={v.email} error={e.email} />
      <Field label="Mobile number (optional)" name="contactNumber" type="tel" autoComplete="tel" inputMode="tel" placeholder="09171234567" defaultValue={v.contactNumber} error={e.contactNumber} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters, with a letter and a number." error={e.password} />
      <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required error={e.confirmPassword} />
      <Button type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</Button>
      <p className="text-[13px] text-ink-soft">
        Already registered? <Link href="/login" className="font-semibold text-accent">Sign in</Link>
      </p>
    </form>
  );
}
