import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { QUOTE_STATUSES, dateStr, itemsToText, num, type Item } from "@/lib/crm";
import { saveQuotation, quotationToInvoice } from "@/lib/crm-actions";
import { PrintButton } from "@/components/print-button";
import { CrmDoc } from "@/components/crm-doc";
import { CrmShell, Badge, Field, Options, inputCls } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function QuotationDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const qid = Number(id);
  const q = (await query<Record<string, unknown>>("SELECT * FROM crm_quotations WHERE id = ?", [qid]))[0];
  if (!q) notFound();
  const items = await query<Item>("SELECT service_name, description, quantity, rate, amount FROM crm_quotation_items WHERE quotation_id = ? ORDER BY id", [qid]);
  const customer = q.customer_id
    ? (await query<Record<string, unknown>>("SELECT name, business_name, phone, email, address, city, gst_number FROM crm_customers WHERE id = ?", [Number(q.customer_id)]))[0] ?? null
    : q.lead_id
      ? (await query<Record<string, unknown>>("SELECT name, business_name, phone, email FROM leads WHERE id = ?", [Number(q.lead_id)]))[0] ?? null
      : null;
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const leads = await query<{ id: number; name: string }>("SELECT id, name FROM leads ORDER BY id DESC LIMIT 200");
  return (
    <CrmShell title={`Quotation ${q.quote_no}`} saved={sp.saved} err={sp.err}>
      <div className="no-print mt-4 flex flex-wrap items-center gap-2">
        <Badge value={String(q.status)} />
        <PrintButton />
        <form action={quotationToInvoice}>
          <input type="hidden" name="id" value={qid} />
          <button className="btn btn-primary">Convert to invoice</button>
        </form>
      </div>
      <CrmDoc
        kind="Quotation" number={String(q.quote_no)} issueDate={dateStr(q.issue_date)}
        secondDateLabel="Valid until" secondDate={dateStr(q.valid_until)}
        customer={customer as never} items={items}
        subtotal={num(q.subtotal)} discount={num(q.discount)} gstPercent={num(q.gst_percent)}
        gstAmount={num(q.gst_amount)} total={num(q.total)} terms={q.terms ? String(q.terms) : null}
      />
      <details className="no-print mt-8 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Edit quotation</summary>
        <form action={saveQuotation} className="mt-4 grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={qid} />
          <Field label="Customer">
            <select name="customer_id" defaultValue={q.customer_id ? String(q.customer_id) : ""} className={inputCls}>
              <option value="">Choose customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Or lead">
            <select name="lead_id" defaultValue={q.lead_id ? String(q.lead_id) : ""} className={inputCls}>
              <option value="">Choose lead</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Status"><select name="status" defaultValue={String(q.status)} className={inputCls}><Options values={QUOTE_STATUSES} current={String(q.status)} /></select></Field>
          <Field label="Issue date"><input name="issue_date" type="date" defaultValue={dateStr(q.issue_date)} className={inputCls} /></Field>
          <Field label="Valid until"><input name="valid_until" type="date" defaultValue={dateStr(q.valid_until)} className={inputCls} /></Field>
          <Field label="Discount (₹)"><input name="discount" type="number" min="0" step="any" defaultValue={num(q.discount)} className={inputCls} /></Field>
          <Field label="GST %"><input name="gst_percent" type="number" min="0" max="100" step="any" defaultValue={num(q.gst_percent)} className={inputCls} /></Field>
          <div className="md:col-span-3">
            <Field label="Items — one per line: Service | description | quantity | rate">
              <textarea name="items" rows={4} required defaultValue={itemsToText(items)} className={inputCls} />
            </Field>
          </div>
          <div className="md:col-span-3"><Field label="Terms"><textarea name="terms" rows={2} defaultValue={q.terms ? String(q.terms) : ""} className={inputCls} /></Field></div>
          <div><button className="btn btn-primary">Save quotation</button></div>
        </form>
      </details>
    </CrmShell>
  );
}
