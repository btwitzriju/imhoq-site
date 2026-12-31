"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, register, forgotPassword, resetPassword, type FormState } from "@/lib/actions";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-ink">{label}{children}</label>;
}
function Msg({ s }: { s: FormState }) {
  return s ? <p role="status" className={s.ok ? "text-green-700" : "text-red-700"}>{s.message}</p> : null;
}

export function LoginForm({ reset, role = "student", next }: { reset?: boolean; role?: "student" | "client"; next?: string }) {
  const [s, a, pending] = useActionState<FormState, FormData>(login, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {reset && <p className="text-green-700">Password changed. Please log in.</p>}
      <Field label="Email"><input name="email" type="email" required autoComplete="email" className={input} /></Field>
      <Field label="Password"><input name="password" type="password" required autoComplete="current-password" className={input} /></Field>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Log in"}</button>
      <Msg s={s} />
      <p className="text-sm"><Link href="/dreamcatcher/forgot" className="underline">Forgot password?</Link> · <Link href={role === "client" ? "/client/register" : "/dreamcatcher/register"} className="underline">Create an account</Link></p>
    </form>
  );
}

export function RegisterForm({ role = "student" }: { role?: "student" | "client" }) {
  const [s, a, pending] = useActionState<FormState, FormData>(register, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      <input type="hidden" name="role" value={role} />
      <Field label="Full name"><input name="name" required autoComplete="name" className={input} /></Field>
      <Field label="Email"><input name="email" type="email" required autoComplete="email" className={input} /></Field>
      <Field label="Phone number"><input name="phone" type="tel" required autoComplete="tel" className={input} /></Field>
      <Field label="Password (at least 8 characters)"><input name="password" type="password" minLength={8} required autoComplete="new-password" className={input} /></Field>
      <label className="flex items-start gap-3 text-sm"><input name="agree" type="checkbox" required className="mt-1" /><span>I agree to the <Link href="/privacy" className="underline">Privacy Policy</Link> and <Link href="/terms" className="underline">Terms</Link>. If I am under 18, a parent or guardian agrees too.</span></label>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Create account"}</button>
      <Msg s={s} />
      <p className="text-sm">Already registered? <Link href={role === "client" ? "/client/login" : "/dreamcatcher/login"} className="underline">Log in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [s, a, pending] = useActionState<FormState, FormData>(forgotPassword, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      <Field label="Your registered email"><input name="email" type="email" required autoComplete="email" className={input} /></Field>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Send reset link"}</button>
      <Msg s={s} />
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, a, pending] = useActionState<FormState, FormData>(resetPassword, null);
  return (
    <form action={a} className="mt-8 grid gap-4">
      <input type="hidden" name="token" value={token} />
      <Field label="New password (at least 8 characters)"><input name="password" type="password" minLength={8} required autoComplete="new-password" className={input} /></Field>
      <button disabled={pending} className="btn btn-primary">{pending ? "Please wait..." : "Save new password"}</button>
      <Msg s={s} />
    </form>
  );
}
