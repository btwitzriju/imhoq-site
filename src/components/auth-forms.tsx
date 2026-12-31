"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { login, register, forgotPassword, resetPassword, type FormState } from "@/lib/actions";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-ink">{label}{children}</label>;
}
function Msg({ s }: { s: FormState }) {
  if (!s) return null;
  return (
    <p role={s.ok ? "status" : "alert"} className={`rounded-lg border p-3 text-sm ${s.ok ? "border-green-600 text-green-800" : "border-red-600 text-red-800"}`}>
      {s.message}
    </p>
  );
}
function PasswordField({ label, autoComplete }: { label: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label}>
      <span className="relative block">
        <input name="password" type={show ? "text" : "password"} minLength={autoComplete === "new-password" ? 8 : undefined} required autoComplete={autoComplete} className={`${input} pr-16`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-sm font-semibold text-ink/70 underline">
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </Field>
  );
}
const emailInput = <input name="email" type="email" required autoComplete="email" autoCapitalize="none" spellCheck={false} className={input} />;

export function LoginForm({ reset, role = "student", next }: { reset?: boolean; role?: "student" | "client" | "crm"; next?: string }) {
  const [s, a, pending] = useActionState<FormState, FormData>(login, null);
  const forgot = role === "student" ? "/dreamcatcher/forgot" : `/dreamcatcher/forgot?from=${role}`;
  return (
    <form action={a} className="mt-8 grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {reset && <p role="status" className="rounded-lg border border-green-600 p-3 text-sm text-green-800">Password changed. Please log in with your new password.</p>}
      <Field label="Email">{emailInput}</Field>
      <PasswordField label="Password" autoComplete="current-password" />
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Log in"}</button>
      <Msg s={s} />
      {role === "crm" ? (
        <p className="text-sm"><Link href={forgot} className="underline">Forgot password?</Link></p>
      ) : (
        <p className="text-sm">
          <Link href={forgot} className="underline">Forgot password?</Link> ·{" "}
          <Link href={role === "client" ? "/client/register" : "/dreamcatcher/register"} className="underline">Create an account</Link>
          <br />
          {role === "client"
            ? <>Are you a student? <Link href="/dreamcatcher/login" className="underline">Student login</Link></>
            : <>Are you a client? <Link href="/client/login" className="underline">Client login</Link></>}
        </p>
      )}
    </form>
  );
}

export function RegisterForm({ role = "student" }: { role?: "student" | "client" }) {
  const [s, a, pending] = useActionState<FormState, FormData>(register, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      <input type="hidden" name="role" value={role} />
      <Field label="Full name"><input name="name" required autoComplete="name" className={input} /></Field>
      <Field label="Email">{emailInput}</Field>
      <Field label="Phone number"><input name="phone" type="tel" required autoComplete="tel" inputMode="tel" className={input} /></Field>
      <PasswordField label="Password (at least 8 characters)" autoComplete="new-password" />
      <label className="flex items-start gap-3 text-sm"><input name="agree" type="checkbox" required className="mt-1" /><span>I agree to the <Link href="/privacy" className="underline">Privacy Policy</Link> and <Link href="/terms" className="underline">Terms</Link>. If I am under 18, a parent or guardian agrees too.</span></label>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Create account"}</button>
      <Msg s={s} />
      <p className="text-sm">
        Already registered? <Link href={role === "client" ? "/client/login" : "/dreamcatcher/login"} className="underline">Log in</Link>
        <br />
        {role === "client"
          ? <>Are you a student? <Link href="/dreamcatcher/register" className="underline">Create a student account</Link></>
          : <>Are you a client? <Link href="/client/register" className="underline">Create a client account</Link></>}
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [s, a, pending] = useActionState<FormState, FormData>(forgotPassword, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      <Field label="Your registered email">{emailInput}</Field>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Send reset link"}</button>
      <Msg s={s} />
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, a, pending] = useActionState<FormState, FormData>(resetPassword, null);
  const [mismatch, setMismatch] = useState(false);
  return (
    <form
      action={a}
      className="mt-8 grid gap-4"
      onSubmit={(e) => {
        const fd = new FormData(e.currentTarget);
        const bad = fd.get("password") !== fd.get("confirm");
        setMismatch(bad);
        if (bad) e.preventDefault();
      }}
    >
      <input type="hidden" name="token" value={token} />
      <PasswordField label="New password (at least 8 characters)" autoComplete="new-password" />
      <Field label="Type the new password again"><input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={input} /></Field>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Save new password"}</button>
      {mismatch && <p role="alert" className="rounded-lg border border-red-600 p-3 text-sm text-red-800">The two passwords do not match. Please type them again.</p>}
      <Msg s={s} />
    </form>
  );
}
