"use client";
import { useActionState } from "react";
import { saveLead, type FormState } from "@/lib/actions";
import { services } from "@/lib/site";

const field = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
export function EnquiryForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(saveLead, null);
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="source" value="contact" />
      <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="text-sm font-semibold text-ink">Name<input name="name" required className={field} /></label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="text-sm font-semibold text-ink">Email<input name="email" type="email" required className={field} /></label>
        <label className="text-sm font-semibold text-ink">Phone<input name="phone" type="tel" required className={field} /></label>
      </div>
      <label className="text-sm font-semibold text-ink">I am interested in
        <select name="interest" className={field}>
          {services.map((s) => <option key={s.slug}>{s.title}</option>)}
          <option>A Dreamcatcher course</option>
        </select>
      </label>
      <label className="text-sm font-semibold text-ink">Message<textarea name="message" rows={5} required className={field} /></label>
      <button disabled={pending} className="btn btn-primary w-fit">{pending ? "Sending..." : "Send enquiry"}</button>
      {state && <p role="status" className={state.ok ? "text-green-700" : "text-red-700"}>{state.message}</p>}
    </form>
  );
}
