"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { signIn, type FormState } from "../actions";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  const confirmed = params.get("confirmed") === "1";
  const linkFailed = params.get("error") === "link";
  const deactivated = params.get("deactivated") === "1";

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {confirmed && !state.error ? (
        <Alert tone="ok" title="Your email is confirmed.">Sign in to start your application.</Alert>
      ) : null}
      {linkFailed && !state.error ? (
        <Alert tone="bad" title="That link did not work.">It may have expired. Sign in, or register again to get a new link.</Alert>
      ) : null}
      {deactivated && !state.error ? (
        <Alert tone="bad" title="This account is deactivated.">Contact the BPLO if you think this is a mistake.</Alert>
      ) : null}
      {state.error ? <Alert tone="bad">{state.error}</Alert> : null}
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      <Field label="Email address" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required error={state.fieldErrors?.password} />
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <p className="text-[13px] text-ink-soft">
        New business owner?{" "}
        <Link href="/register" className="font-semibold text-accent">Create an account</Link> to start your first application.
      </p>
    </form>
  );
}
