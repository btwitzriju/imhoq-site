import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { PAY_METHODS, inr, num, dateStr, itemsToText, invoiceState, waChat, label, type Item } from "@/lib/crm";
import { saveInvoice, addPayment, deletePayment, copyInvoice } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { PrintButton } from "@/components/print-button";
import { CrmDoc } from "@/components/crm-doc";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function InvoiceDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const iid = Number(id);
  const inv = (await query<Record<string, unknown>>("SELECT * FROM crm_invoices WHERE id = ?", [iid]))[0];
  if (!inv) notFound();
  const [items, payments, customer, customers] = await Promise.all([
    query<Item>("SELECT service_name, description, quantity, rate, amount FROM crm_invoice_items WHERE invoice_id = ? ORDER BY id", [iid]),
    query<{ id: number; amount: number; paid_on: string; method: string; transaction_id: string | null; notes: string | null }>(
      "SELECT id, amount, paid_on, method, transaction_id, notes FROM crm_payments WHERE invoice_id = ? ORDER BY paid_on, id", [iid]),
    query<Record<string, unknown>>("SELECT name, business_name, phone, email, address, city, gst_number FROM crm_customers WHERE id = ?", [Number(inv.customer_id)]),
    query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300"),
  ]);
  const cust = customer[0] ?? null;
  const paid = payments.reduce((s, p) => s + num(p.amount), 0);
  const total = num(inv.total);
  const due = total - paid;
  const state = invoiceState(total, paid, dateStr(inv.due_date), String(inv.status));
  const reminder = cust && due > 0
    ? waChat(cust.phone as string, `Hello ${cust.name}, a gentle reminder from ImHoq: invoice ${inv.invoice_no} has a balance of ${inr(due)}${inv.due_date ? ` (due ${dateStr(inv.due_date)})` : ""}. Please let me know if you need the payment details again. Thank you!`)
    : null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <CrmShell title={`Invoice ${inv.invoice_no}`} saved={sp.saved} err={sp.err}>
      <div className="no-print mt-4 flex flex-wrap items-center gap-2">
        <Badge value={state} />
        <PrintButton />
        {reminder && <a href={reminder} target="_blank" rel="noreferrer" className="btn">WhatsApp payment reminder</a>}
        <form action={copyInvoice}><input type="hidden" name="id" value={iid} /><button className="btn">Copy to new invoice</button></form>
      </div>
      <CrmDoc
        kind="Invoice" number={String(inv.invoice_no)} issueDate={dateStr(inv.issue_date)}
        secondDateLabel="Due date" secondDate={dateStr(inv.due_date)}
        customer={cust as never} items={items}
        subtotal={num(inv.subtotal)} discount={num(inv.discount)} gstPercent={num(inv.gst_percent)}
        gstAmount={num(inv.gst_amount)} total={total} terms={inv.terms ? String(inv.terms) : null}
        paid={paid}
      />

      <div className="no-print mt-8 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <h2 className="text-lg font-extrabold text-(--crm-ink)">Payments received ({inr(paid)} of {inr(total)})</h2>
        {payments.length ? (
          <Table head={["Date", "Amount", "Method", "Transaction ID", "Notes", ""]}>
            {payments.map((p) => (
              <tr key={p.id} className={tr}>
                <td className={td}>{dateStr(p.paid_on)}</td><td className={td}>{inr(p.amount)}</td>
                <td className={td}>{label(p.method)}</td><td className={td}>{p.transaction_id ?? ""}</td><td className={td}>{p.notes ?? ""}</td>
                <td className={td}>
                  <form action={deletePayment}>
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="invoice_id" value={iid} />
                    <ConfirmButton message="Delete this payment entry?" className="text-xs underline">Delete</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </Table>
        ) : <p className="mt-3">No payment received yet.</p>}
        <form action={addPayment} className="mt-4 grid gap-4 md:grid-cols-4">
          <input type="hidden" name="invoice_id" value={iid} />
          <Field label="Amount (₹) *"><input name="amount" type="number" min="0" step="any" required defaultValue={due > 0 ? due : ""} className={inputCls} /></Field>
          <Field label="Date"><input name="paid_on" type="date" defaultValue={today} className={inputCls} /></Field>
          <Field label="Method"><select name="method" defaultValue="upi" className={inputCls}><Options values={PAY_METHODS} current="upi" /></select></Field>
          <Field label="Transaction ID"><input name="transaction_id" className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Add payment</button></div>
        </form>
      </div>

      <details className="no-print mt-8 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Edit invoice</summary>
        <form action={saveInvoice} className="mt-4 grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={iid} />
          <Field label="Customer *">
            <select name="customer_id" required defaultValue={String(inv.customer_id)} className={inputCls}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Issue date"><input name="issue_date" type="date" defaultValue={dateStr(inv.issue_date)} className={inputCls} /></Field>
          <Field label="Due date"><input name="due_date" type="date" defaultValue={dateStr(inv.due_date)} className={inputCls} /></Field>
          <Field label="Discount (₹)"><input name="discount" type="number" min="0" step="any" defaultValue={num(inv.discount)} className={inputCls} /></Field>
          <Field label="GST %"><input name="gst_percent" type="number" min="0" max="100" step="any" defaultValue={num(inv.gst_percent)} className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={String(inv.status)} className={inputCls}>
              <option value="sent">Sent</option><option value="draft">Draft</option><option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold text-(--crm-ink)">
            <input type="checkbox" name="is_recurring" defaultChecked={Boolean(inv.is_recurring)} /> Monthly recurring invoice
          </label>
          <div className="md:col-span-3">
            <Field label="Items — one per line: Service | description | quantity | rate">
              <textarea name="items" rows={4} required defaultValue={itemsToText(items)} className={inputCls} />
            </Field>
          </div>
          <div className="md:col-span-3"><Field label="Terms"><textarea name="terms" rows={2} defaultValue={inv.terms ? String(inv.terms) : ""} className={inputCls} /></Field></div>
          <div><button className="btn btn-primary">Save invoice</button></div>
        </form>
      </details>
    </CrmShell>
  );
}
