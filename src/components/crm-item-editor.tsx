"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { inr, num } from "@/lib/crm";
import { inputCls } from "@/components/crm-ui";

export type EditorItem = { service_name: string; description: string | null; quantity: number; rate: number };

const COMMON_SERVICES = [
  "Website Development",
  "School Website + Software",
  "Digital Marketing",
  "Facebook Ads",
  "Google Business Profile",
  "Logo & Branding",
  "AI Video Ad",
  "Monthly Maintenance",
  "Other",
];

type Row = { key: number; service: string; description: string; qty: string; rate: string };

const clean = (s: string) => s.replace(/[|\r\n]+/g, " ").trim();
const round2 = (n: number) => Math.round(n * 100) / 100;

// Friendly invoice/quotation item rows with a live total. Submits through the
// same hidden field names the server actions already read:
// items (pipe lines), discount, gst_percent.
export function CrmItemEditor({
  initialItems, initialDiscount = 0, initialGst = 18,
}: {
  initialItems?: EditorItem[];
  initialDiscount?: number;
  initialGst?: number;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const nextKey = useRef(1000);
  const [rows, setRows] = useState<Row[]>(() =>
    initialItems?.length
      ? initialItems.map((i, ix) => ({
          key: ix,
          service: i.service_name ?? "",
          description: i.description ?? "",
          qty: String(num(i.quantity) || 1),
          rate: i.rate ? String(num(i.rate)) : "",
        }))
      : [{ key: 0, service: "", description: "", qty: "1", rate: "" }]
  );
  const [discount, setDiscount] = useState(initialDiscount ? String(initialDiscount) : "0");
  const [gst, setGst] = useState(String(initialGst));
  const [error, setError] = useState("");

  const lines = useMemo(
    () =>
      rows.map((r) => {
        const qty = num(r.qty) > 0 ? num(r.qty) : 0;
        const rate = Math.max(0, num(r.rate));
        return { ...r, qtyNum: qty, rateNum: rate, amount: round2(qty * rate) };
      }),
    [rows]
  );
  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const discRaw = Math.max(0, num(discount));
  const disc = Math.min(discRaw, subtotal);
  const gstPercent = Math.min(100, Math.max(0, num(gst)));
  const gstAmount = round2((subtotal - disc) * (gstPercent / 100));
  const total = round2(subtotal - disc + gstAmount);
  const valid = lines.some((l) => clean(l.service) && l.rateNum > 0 && l.qtyNum > 0);

  const itemsText = lines
    .filter((l) => clean(l.service) || l.rateNum > 0)
    .map((l) => [clean(l.service) || "Service", clean(l.description), l.qtyNum || 1, l.rateNum].join(" | "))
    .join("\n");

  // Block the parent form submit when nothing billable is entered.
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const onSubmit = (e: Event) => {
      if (!valid) {
        e.preventDefault();
        setError("Add at least one item with a service name and a rate above ₹0, then save.");
        rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        setError("");
      }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, [valid]);

  const patch = (key: number, field: keyof Row, value: string) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const addRow = () =>
    setRows((rs) => [...rs, { key: nextKey.current++, service: "", description: "", qty: "1", rate: "" }]);
  const removeRow = (key: number) =>
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));

  const labelCls = "text-[11px] font-bold uppercase tracking-wide text-(--crm-dim)";

  return (
    <div ref={rootRef} className="rounded-2xl border border-(--crm-border) bg-(--crm-surface2) p-4">
      <input type="hidden" name="items" value={itemsText} />
      <input type="hidden" name="discount" value={disc} />
      <input type="hidden" name="gst_percent" value={gstPercent} />
      <datalist id={listId}>
        {COMMON_SERVICES.map((s) => <option key={s} value={s} />)}
      </datalist>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold text-(--crm-ink)">Items — what are you charging for?</h3>
        <span className="text-xs font-semibold text-(--crm-dim)">Type the rate, the amount and total update automatically.</span>
      </div>

      <div className="mt-3 space-y-3">
        {lines.map((l, ix) => (
          <div key={l.key} className="rounded-xl border border-(--crm-border) bg-(--crm-surface) p-3">
            <div className="grid gap-3 md:grid-cols-[2fr_2fr_76px_128px_112px_40px] md:items-end">
              <label className="block">
                <span className={labelCls}>Service name *</span>
                <input
                  value={l.service} list={listId} placeholder="e.g. Website Development"
                  onChange={(e) => patch(l.key, "service", e.target.value)}
                  className={`${inputCls} mt-1`} aria-label={`Item ${ix + 1} service name`}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Description</span>
                <input
                  value={l.description} placeholder="e.g. Business website, 5 pages"
                  onChange={(e) => patch(l.key, "description", e.target.value)}
                  className={`${inputCls} mt-1`} aria-label={`Item ${ix + 1} description`}
                />
              </label>
              <div className="grid grid-cols-[76px_1fr_1fr] items-end gap-3 md:contents">
                <label className="block">
                  <span className={labelCls}>Qty</span>
                  <input
                    value={l.qty} type="number" min="0" step="any" inputMode="decimal"
                    onChange={(e) => patch(l.key, "qty", e.target.value)}
                    className={`${inputCls} mt-1`} aria-label={`Item ${ix + 1} quantity`}
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>Rate (₹) *</span>
                  <input
                    value={l.rate} type="number" min="0" step="any" inputMode="decimal" placeholder="0"
                    onChange={(e) => patch(l.key, "rate", e.target.value)}
                    className={`${inputCls} mt-1`} aria-label={`Item ${ix + 1} rate in rupees`}
                  />
                </label>
                <div>
                  <span className={labelCls}>Amount</span>
                  <div className="crm-num mt-1 rounded-xl bg-(--crm-soft) px-3 py-2.5 text-right text-sm font-extrabold text-(--crm-ink)">
                    {inr(l.amount)}
                  </div>
                </div>
              </div>
              <button
                type="button" onClick={() => removeRow(l.key)} disabled={rows.length <= 1}
                aria-label={`Remove item ${ix + 1}`} title="Remove this item"
                className="hidden h-10 w-10 place-items-center rounded-xl border border-(--crm-border) text-lg font-bold text-(--crm-danger) disabled:opacity-30 md:grid"
              >
                ×
              </button>
            </div>
            {rows.length > 1 && (
              <button type="button" onClick={() => removeRow(l.key)} className="mt-2 text-xs font-bold text-(--crm-danger) underline md:hidden">
                Remove this item
              </button>
            )}
          </div>
        ))}
      </div>

      <button type="button" onClick={addRow} className="btn mt-3">+ Add item</button>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-(--crm-dangerbg) px-4 py-2.5 text-sm font-bold text-(--crm-danger)">{error}</p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>Discount (₹)</span>
            <input
              value={discount} type="number" min="0" step="any" inputMode="decimal"
              onChange={(e) => setDiscount(e.target.value)} className={`${inputCls} mt-1`}
            />
            {discRaw > subtotal && subtotal > 0 && (
              <span className="mt-1 block text-xs font-semibold text-(--crm-warn)">Discount cannot be more than the subtotal, so {inr(disc)} will be used.</span>
            )}
          </label>
          <label className="block">
            <span className={labelCls}>GST %</span>
            <input
              value={gst} type="number" min="0" max="100" step="any" inputMode="decimal"
              onChange={(e) => setGst(e.target.value)} className={`${inputCls} mt-1`}
            />
            <span className="mt-1 block text-xs font-semibold text-(--crm-dim)">Set 0 if no GST. 18% is the usual rate for services.</span>
          </label>
        </div>

        <div className="rounded-2xl bg-[#0a1f5c] p-4 text-white [print-color-adjust:exact]">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-white/70">Subtotal</span><span className="crm-num font-bold">{inr(subtotal)}</span></div>
            {disc > 0 && <div className="flex justify-between"><span className="text-white/70">Discount</span><span className="crm-num font-bold">-{inr(disc)}</span></div>}
            <div className="flex justify-between">
              <span className="text-white/70">GST ({gstPercent}%)</span>
              <span className="crm-num font-bold">{gstAmount > 0 ? inr(gstAmount) : "₹0"}</span>
            </div>
          </div>
          <div className="mt-3 border-t border-white/25 pt-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">Grand total — customer will pay</div>
            <div className="crm-num mt-0.5 text-3xl font-extrabold tracking-tight">{inr(total)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
