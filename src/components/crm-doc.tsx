import { inr, num, dateStr, type Item } from "@/lib/crm";
import { getSettings } from "@/lib/settings";

// Printable quotation / invoice document. Print or save as PDF from the browser.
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
  return (
    <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-8 text-(--crm-ink)">
      <div className="flex flex-wrap justify-between gap-4 border-b border-(--crm-border) pb-5">
        <div>
          <div className="text-2xl font-bold">{s.crm_company_name || "ImHoq"}</div>
          {s.crm_company_address && <div className="whitespace-pre-line text-sm">{s.crm_company_address}</div>}
          <div className="text-sm">{s.phone} · {s.email}{s.crm_website ? ` · ${s.crm_website}` : ""}</div>
          {s.crm_gst_number && <div className="text-sm">GSTIN: {s.crm_gst_number}</div>}
        </div>
        <div className="text-right">
          <div className="text-xl font-bold">{kind}</div>
          <div>{number}</div>
          <div className="text-sm">Date: {dateStr(issueDate)}</div>
          {secondDate && <div className="text-sm">{secondDateLabel}: {dateStr(secondDate)}</div>}
        </div>
      </div>
      <div className="py-5">
        <div className="text-sm font-semibold">Billed to</div>
        <div className="text-lg font-bold">{customer?.name ?? "-"}</div>
        {customer?.business_name && <div>{customer.business_name}</div>}
        {customer?.address && <div className="whitespace-pre-line text-sm">{customer.address}</div>}
        {customer?.city && <div className="text-sm">{customer.city}</div>}
        <div className="text-sm">{[customer?.phone, customer?.email].filter(Boolean).join(" · ")}</div>
        {customer?.gst_number && <div className="text-sm">GSTIN: {customer.gst_number}</div>}
      </div>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-(--crm-border)"><th className="py-2">Service</th><th>Qty</th><th>Rate</th><th className="text-right">Amount</th></tr>
        </thead>
        <tbody>
          {items.map((i, ix) => (
            <tr key={ix} className="border-b border-(--crm-border) align-top">
              <td className="py-2">{i.service_name}{i.description && <div className="text-xs">{i.description}</div>}</td>
              <td>{num(i.quantity)}</td><td>{inr(i.rate)}</td><td className="text-right">{inr(i.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ml-auto mt-4 w-64 space-y-1 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
        {discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{inr(discount)}</span></div>}
        {gstAmount > 0 && <div className="flex justify-between"><span>GST ({num(gstPercent)}%)</span><span>{inr(gstAmount)}</span></div>}
        <div className="flex justify-between border-t border-(--crm-border) pt-2 text-lg font-bold"><span>Total</span><span>{inr(total)}</span></div>
        {paid != null && (
          <>
            <div className="flex justify-between"><span>Paid</span><span>{inr(paid)}</span></div>
            <div className="flex justify-between font-bold"><span>Balance due</span><span>{inr(total - paid)}</span></div>
          </>
        )}
      </div>
      {(s.upi_id || s.crm_bank_details) && (
        <div className="mt-6 border-t border-(--crm-border) pt-4 text-sm">
          <div className="font-semibold">Payment details</div>
          {s.upi_id && <div>UPI: {s.upi_id}{s.payee_name ? ` (${s.payee_name})` : ""}</div>}
          {s.crm_bank_details && <div className="whitespace-pre-line">{s.crm_bank_details}</div>}
        </div>
      )}
      {(terms || (kind === "Quotation" ? s.crm_quotation_terms : s.crm_invoice_terms)) && (
        <div className="mt-4 whitespace-pre-line text-sm"><span className="font-semibold">Terms: </span>{terms || (kind === "Quotation" ? s.crm_quotation_terms : s.crm_invoice_terms)}</div>
      )}
      <div className="mt-8 text-sm">Thank you for your business.<br />{s.crm_owner_name || s.signer_name || "Imdadul Hoque Riju"}</div>
    </div>
  );
}
