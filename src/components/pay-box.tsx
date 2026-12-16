"use client";
import { useActionState, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { submitPayment, type FormState } from "@/lib/actions";

const field = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
export function PayBox({ title, slug, amount, kind, canSubmit, upiId, payeeName, waHref, bookingLink }: { title: string; slug: string; amount: number; kind: "course" | "session"; canSubmit: boolean; upiId: string; payeeName: string; waHref: string; bookingLink: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitPayment, null);
  const [copied, setCopied] = useState(false);
  const link = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(title)}`;
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="rounded-2xl border border-line p-6">
        <h2 className="font-display text-2xl font-bold text-ink">Step 1: Pay by UPI</h2>
        <p className="mt-4">Amount to pay</p>
        <p className="font-display text-4xl font-bold text-ink">₹{amount.toLocaleString("en-IN")}</p>
        <p className="mt-4">UPI ID</p>
        <p className="flex flex-wrap items-center gap-3">
          <b className="break-all text-ink">{upiId}</b>
          <button type="button" className="btn !px-4 !py-1 text-sm" onClick={() => { navigator.clipboard?.writeText(upiId); setCopied(true); }}>{copied ? "Copied" : "Copy"}</button>
        </p>
        <a href={link} className="btn btn-primary mt-5 inline-block">Open UPI app</a>
        <div className="mt-6 w-fit rounded-xl border border-line bg-white p-3"><QRCodeSVG value={link} size={168} /></div>
        <p className="mt-2 text-sm">Scan with any UPI app, or tap the button on your phone. Never share your UPI PIN or OTP with anyone.</p>
      </div>
      {canSubmit ? (
      <form action={action} className="grid content-start gap-4">
        <h2 className="font-display text-2xl font-bold text-ink">Step 2: Confirm your payment</h2>
        <input type="hidden" name="kind" value={kind} /><input type="hidden" name="slug" value={slug} />
        <label className="text-sm font-semibold text-ink">Your name<input name="name" required className={field} /></label>
        <label className="text-sm font-semibold text-ink">Phone number<input name="phone" type="tel" required className={field} /></label>
        <label className="text-sm font-semibold text-ink">Email (for the confirmation, optional)<input name="email" type="email" className={field} /></label>
        <label className="text-sm font-semibold text-ink">UPI transaction ID<input name="utr" required className={field} /></label>
        <button disabled={pending} className="btn btn-primary w-fit">{pending ? "Sending..." : "Submit payment details"}</button>
        {state && <p role="status" className={state.ok ? "text-green-700" : "text-red-700"}>{state.message}</p>}
        {state?.ok && kind === "session" && bookingLink && <a href={bookingLink} className="btn w-fit">Choose your session time</a>}
        <p className="text-sm">We confirm your booking after checking the payment.</p>
      </form>
      ) : (
        <div className="grid content-start gap-4">
          <h2 className="font-display text-2xl font-bold text-ink">Step 2: Send us the payment proof</h2>
          <p>After you pay, send the payment screenshot on WhatsApp. We will confirm your booking.</p>
          <a href={waHref} className="btn btn-primary w-fit">Send screenshot on WhatsApp</a>
        </div>
      )}
    </div>
  );
}
