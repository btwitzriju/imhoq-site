"use client";
import { useActionState, useEffect, useState } from "react";
import { saveLead, type FormState } from "@/lib/actions";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
export function LeadPopup() {
  const [open, setOpen] = useState(false);
  const [s, action, pending] = useActionState<FormState, FormData>(saveLead, null);
  useEffect(() => {
    try { if (sessionStorage.getItem("leadPopup")) return; } catch {}
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  function close() { setOpen(false); try { sessionStorage.setItem("leadPopup", "1"); } catch {} }
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="lp-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-auto rounded-2xl bg-white p-7 shadow-2xl">
        <button onClick={close} aria-label="Close" className="absolute right-4 top-3 text-3xl leading-none">×</button>
        <h2 id="lp-title" className="pr-6 font-display text-2xl font-bold text-ink">Let’s talk about your goal</h2>
        <p className="mt-2">Leave your details and I’ll get back to you.</p>
        {s?.ok ? <p role="status" className="mt-6 text-green-700">{s.message}</p> : (
          <form action={action} className="mt-4 grid gap-3">
            <input type="hidden" name="source" value="popup" />
            <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <label className="text-sm font-semibold text-ink">Name<input name="name" required autoFocus autoComplete="name" className={input} /></label>
            <label className="text-sm font-semibold text-ink">Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
            <label className="text-sm font-semibold text-ink">Phone number<input name="phone" type="tel" required autoComplete="tel" className={input} /></label>
            <button disabled={pending} className="btn btn-primary mt-2">{pending ? "Sending..." : "Submit"}</button>
            {s && <p role="status" className="text-red-700">{s.message}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
