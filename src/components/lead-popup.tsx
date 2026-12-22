"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveLead, type FormState } from "@/lib/actions";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
const KEY = "leadPopupClosedAt";
const WEEK = 7 * 24 * 60 * 60 * 1000;
// Never on payment, login, register or policy pages.
const BLOCKED = [/^\/pay(\/|$)/, /login/, /register/, /forgot/, /reset/, /^\/(privacy|terms|refund-policy|course-access)(\/|$)/];

export function LeadPopup() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const shown = useRef(false);
  const [s, action, pending] = useActionState<FormState, FormData>(saveLead, null);

  useEffect(() => {
    if (BLOCKED.some((r) => r.test(path))) return;
    try {
      const closedAt = Number(localStorage.getItem(KEY) ?? 0);
      if (closedAt && Date.now() - closedAt < WEEK) return;
    } catch {}
    const show = () => { if (!shown.current) { shown.current = true; setOpen(true); } };
    const timer = setTimeout(show, 30000); // after 30 seconds
    const onScroll = () => { // or after 50% scroll
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.5) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, [path]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("lead-popup", { detail: { open } }));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { if (s?.ok) remember(); }, [s]);

  function remember() { try { localStorage.setItem(KEY, String(Date.now())); } catch {} }
  function close() { setOpen(false); remember(); } // closed -> not again for 7 days

  if (!open || BLOCKED.some((r) => r.test(path))) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="lp-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5">
      <div className="fade-up relative max-h-[92vh] w-full max-w-md overflow-auto rounded-2xl bg-white p-7 shadow-2xl">
        <button onClick={close} aria-label="Close" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-3xl leading-none text-ink hover:bg-mist">×</button>
        <h2 id="lp-title" className="pr-10 font-display text-2xl font-bold text-ink">Tell me what you need</h2>
        <p className="mt-2">I will reply with a plan and a price.</p>
        {s?.ok ? <p role="status" className="mt-6 text-green-700">{s.message}</p> : (
          <form action={action} className="mt-4 grid gap-3">
            <input type="hidden" name="source" value="popup" />
            <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <label className="text-sm font-semibold text-ink">Name<input name="name" required autoFocus autoComplete="name" className={input} /></label>
            <label className="text-sm font-semibold text-ink">Phone number<input name="phone" type="tel" required autoComplete="tel" className={input} /></label>
            <label className="text-sm font-semibold text-ink">What do you need?<textarea name="message" rows={3} required className={input} /></label>
            <button disabled={pending} className="btn btn-primary mt-2">{pending ? "Sending..." : "Send enquiry"}</button>
            {s && <p role="status" className="text-red-700">{s.message}</p>}
          </form>
        )}
        <p className="mt-4 text-sm">Your details stay private. See the <Link href="/privacy" className="font-semibold text-main underline">Privacy Policy</Link>.</p>
      </div>
    </div>
  );
}
