import { inr, num, dateStr, amountInWords, type Item } from "@/lib/crm";
import { getSettings } from "@/lib/settings";
import { IMHOQ_LOGO_DATA_URI } from "@/lib/logo-data";

const NAVY = "#0a1f5c";
const BLUE = "#0066cc";
const RED = "#e11423";

const fmtDate = (v: string) => {
  const d = dateStr(v);
  if (!d) return "";
  const dt = new Date(d + "T00:00:00Z");
  return Number.isNaN(dt.getTime())
    ? d
    : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};
const pct = (v: number) => String(Math.round(v * 100) / 100);

// Premium printable quotation / invoice document (logo, navy header, GST
// split, amount in words). Print or save as PDF from the browser.
// GSTIN / UPI / bank details come from CRM Settings and are only shown when
// filled in there — nothing is hardcoded.
export async function CrmDoc({
  kind, number, issueDate, secondDateLabel, secondDate, customer, items,
  subtotal, discount, gstPercent, gstAmount, total, terms, paid,
}: {
  kind: "Quotation" | "Invoice";
  number: string;
  issueDate: string;
  secondDateLabel: string;
  secondDate: string;
  customer: { name: string; business_name?: string | null; phone?: string | null; email?: string | null; address?: string | null; city?: string | null; gst_number?: string | null } | null;
  items: Item[];
  subtotal: number; discount: number; gstPercent: number; gstAmount: number; total: number;
  terms?: string | null;
  paid?: number;
}) {
  const s = await getSettings();
  const company = (s.crm_company_name || "").trim() || "imhoq";
  const address = (s.crm_company_address || "").trim() || "Jibantala, Canning, South 24 Parganas, West Bengal";
  const phone = (s.phone || "").trim() || "7872592625";
  const email = (s.email || "").trim() || "hello@imhoq.com";
  const website = (s.crm_website || "").trim() || "imhoq.com";
  const gstin = (s.crm_gst_number || "").trim();
  const owner = (s.crm_owner_name || s.signer_name || "").trim() || "Imdadul Hoque Riju";
  const title = kind === "Quotation" ? "QUOTATION" : gstAmount > 0 ? "TAX INVOICE" : "INVOICE";
  const halfPct = num(gstPercent) / 2;
  const cgst = Math.round((gstAmount / 2) * 100) / 100;
  const sgst = Math.round((gstAmount - cgst) * 100) / 100;
  const balance = paid != null ? Math.round((total - paid) * 100) / 100 : null;
  const termsText = terms || (kind === "Quotation" ? s.crm_quotation_terms : s.crm_invoice_terms);
  const exact = "[print-color-adjust:exact]";

  return (
    <div className={`crm-doc mx-auto mt-6 max-w-3xl overflow-hidden rounded-2xl border border-[#c9dcf5] bg-white text-[#14213d] shadow-sm ${exact}`}>
      {/* Navy header band with logo */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-8" style={{ background: NAVY }}>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMHOQ_LOGO_DATA_URI} alt="imhoq logo" className="h-14 w-auto rounded-xl bg-white p-1.5" />
          <div className="text-white">
            <div className="text-xl font-extrabold leading-tight">{company}</div>
            <div className="whitespace-pre-line text-xs text-white/75">{address}</div>
            {gstin && <div className="mt-0.5 text-xs font-bold text-white/90">GSTIN: {gstin}</div>}
          </div>
        </div>
        <div className="text-right text-white">
          <div className="text-2xl font-extrabold tracking-wide">{title}</div>
          <div className="mt-0.5 inline-block rounded-full px-3 py-0.5 text-sm font-bold" style={{ background: RED }}>{number}</div>
          <div className="mt-1.5 text-xs text-white/80">Date: {fmtDate(issueDate)}</div>
          {secondDate && <div className="text-xs text-white/80">{secondDateLabel}: {fmtDate(secondDate)}</div>}
        </div>
      </div>
      <div className="h-1" style={{ background: `linear-gradient(90deg, ${BLUE}, ${RED})` }} />

      <div className="px-6 py-6 sm:px-8">
        {/* Billed to + summary strip */}
        <div className="flex flex-wrap justify-between gap-4">
          <div className="min-w-56 flex-1 rounded-xl bg-[#f4f8ff] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: BLUE }}>
              {kind === "Quotation" ? "Quotation for" : "Billed to"}
            </div>
            <div className="mt-1 text-lg font-extrabold" style={{ color: NAVY }}>{customer?.name ?? "-"}</div>
            {customer?.business_name && <div className="font-semibold">{customer.business_name}</div>}
            {customer?.address && <div className="whitespace-pre-line text-sm text-[#43506b]">{customer.address}</div>}
            {customer?.city && <div className="text-sm text-[#43506b]">{customer.city}</div>}
            {[customer?.phone, customer?.email].filter(Boolean).length > 0 && (
              <div className="text-sm text-[#43506b]">{[customer?.phone, customer?.email].filter(Boolean).join(" · ")}</div>
            )}
            {customer?.gst_number && <div className="text-sm font-semibold">GSTIN: {customer.gst_number}</div>}
          </div>
          <div className="rounded-xl border border-[#c9dcf5] p-4 text-sm">
            <div className="flex justify-between gap-8"><span className="text-[#5b6b8c]">{kind} No.</span><strong>{number}</strong></div>
            <div className="mt-1 flex justify-between gap-8"><span className="text-[#5b6b8c]">Date</span><strong>{fmtDate(issueDate)}</strong></div>
            {secondDate && (
              <div className="mt-1 flex justify-between gap-8"><span className="text-[#5b6b8c]">{secondDateLabel}</span><strong>{fmtDate(secondDate)}</strong></div>
            )}
            {balance != null && (
              <div className="mt-2 border-t border-[#c9dcf5] pt-2">
                <div className="flex justify-between gap-8"><span className="text-[#5b6b8c]">Paid</span><strong>{inr(paid)}</strong></div>
                <div className="flex justify-between gap-8"><span className="text-[#5b6b8c]">Balance due</span>
                  <strong style={{ color: balance > 0 ? RED : "#128c4a" }}>{inr(balance)}</strong></div>
              </div>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="text-white" style={{ background: NAVY }}>
                <th className="rounded-tl-xl px-3 py-2.5 font-bold">#</th>
                <th className="px-3 py-2.5 font-bold">Service</th>
                <th className="px-3 py-2.5 text-center font-bold">Qty</th>
                <th className="px-3 py-2.5 text-right font-bold">Rate</th>
                <th className="rounded-tr-xl px-3 py-2.5 text-right font-bold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, ix) => (
                <tr key={ix} className="align-top" style={{ background: ix % 2 ? "#f4f8ff" : "#ffffff" }}>
                  <td className="px-3 py-2.5 text-[#5b6b8c]">{ix + 1}</td>
                  <td className="px-3 py-2.5">
                    <span className="font-bold" style={{ color: NAVY }}>{i.service_name}</span>
                    {i.description && <div className="text-xs text-[#5b6b8c]">{i.description}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-center">{num(i.quantity)}</td>
                  <td className="px-3 py-2.5 text-right">{inr(i.rate)}</td>
                  <td className="px-3 py-2.5 text-right font-bold">{inr(i.amount)}</td>
                </tr>
              ))}
              {!items.length && (
                <tr><td colSpan={5} className="px-3 py-4 text-center text-[#5b6b8c]">No items on this {kind.toLowerCase()} yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Amount in words + totals */}
        <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-56 flex-1 rounded-xl bg-[#f4f8ff] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: BLUE }}>Amount in words</div>
            <div className="mt-1 font-bold" style={{ color: NAVY }}>{amountInWords(total)}</div>
            {(s.upi_id || s.crm_bank_details) && (
              <div className="mt-3 border-t border-[#c9dcf5] pt-3 text-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: BLUE }}>Payment details</div>
                {s.upi_id && <div className="mt-1">UPI: <strong>{s.upi_id}</strong>{s.payee_name ? ` (${s.payee_name})` : ""}</div>}
                {s.crm_bank_details && <div className="mt-1 whitespace-pre-line">{s.crm_bank_details}</div>}
              </div>
            )}
          </div>

          <div className="w-72 max-w-full overflow-hidden rounded-xl border border-[#c9dcf5] text-sm">
            <div className="space-y-1.5 p-4">
              <div className="flex justify-between"><span className="text-[#5b6b8c]">Subtotal</span><span className="font-semibold">{inr(subtotal)}</span></div>
              {discount > 0 && (
                <div className="flex justify-between"><span className="text-[#5b6b8c]">Discount</span><span className="font-semibold">-{inr(discount)}</span></div>
              )}
              {gstAmount > 0 && (
                <>
                  <div className="flex justify-between"><span className="text-[#5b6b8c]">CGST ({pct(halfPct)}%)</span><span className="font-semibold">{inr(cgst)}</span></div>
                  <div className="flex justify-between"><span className="text-[#5b6b8c]">SGST ({pct(halfPct)}%)</span><span className="font-semibold">{inr(sgst)}</span></div>
                </>
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-white" style={{ background: NAVY }}>
              <span className="text-xs font-bold uppercase tracking-wider text-white/70">Grand total</span>
              <span className="text-xl font-extrabold">{inr(total)}</span>
            </div>
            {paid != null && (
              <div className="space-y-1.5 p-4">
                <div className="flex justify-between"><span className="text-[#5b6b8c]">Paid</span><span className="font-semibold">{inr(paid)}</span></div>
                <div className="flex justify-between">
                  <span className="font-bold">Balance due</span>
                  <span className="font-extrabold" style={{ color: balance && balance > 0 ? RED : "#128c4a" }}>{inr(balance)}</span>
                </div>
                {balance != null && balance <= 0 && total > 0 && (
                  <div className="rounded-lg bg-[#e6f6ec] px-3 py-1.5 text-center text-xs font-extrabold uppercase tracking-wider text-[#128c4a]">Paid in full</div>
                )}
              </div>
            )}
          </div>
        </div>

        {termsText && (
          <div className="mt-6 whitespace-pre-line rounded-xl border border-[#c9dcf5] p-4 text-sm text-[#43506b]">
            <span className="font-bold" style={{ color: NAVY }}>Terms: </span>{termsText}
          </div>
        )}

        {/* Signature */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div className="text-sm text-[#43506b]">Thank you for your business.</div>
          <div className="text-right text-sm">
            <div className="text-[#5b6b8c]">For {company}</div>
            <div className="mt-8 border-t border-[#14213d] pt-1.5 font-extrabold" style={{ color: NAVY }}>{owner}</div>
            <div className="text-xs text-[#5b6b8c]">Authorised signatory</div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-xs font-semibold text-white sm:px-8" style={{ background: NAVY }}>
        <span>{company} · {address}</span>
        <span>{phone} · {email} · {website}</span>
      </div>
    </div>
  );
}
