import Link from "next/link";
import { requireCrm, requireCrmAdmin } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { inr, num, dateStr, invoiceState } from "@/lib/crm";
import { saveInvoice, deleteInvoice } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Stat, Table, td, tr, inputCls, smallBtn } from "@/components/crm-ui";
import { CrmItemEditor } from "@/components/crm-item-editor";
export const dynamic = "force-dynamic";

export default async function Invoices({ searchParams }: { searchParams: Promise<{ customer?: string; new?: string; saved?: string; err?: string }> }) {
  const access = await requireCrm('invoices');
  const sp = await searchParams;
  const rows = await query<{ id: number; invoice_no: string; total: number; paid: number; due_date: string; issue_date: string; status: string; is_recurring: number; customer: string }>(
    `SELECT i.id, i.invoice_no, i.total, i.due_date, i.issue_date, i.status, i.is_recurring, c.name AS customer,
       COALESCE(p.paid,0) AS paid
     FROM crm_invoices i JOIN crm_customers c ON c.id = i.customer_id
     LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
     ORDER BY i.id DESC LIMIT 300`
  );
  const customers = await query<{ id: number; name: string; business_name: string | null }>("SELECT id, name, business_name FROM crm_customers ORDER BY name LIMIT 300");
  const today = new Date().toISOString().slice(0, 10);
  const billed = rows.filter((i) => i.status === "sent").reduce((s, i) => s + num(i.total), 0);
  const collected = rows.reduce((s, i) => s + num(i.paid), 0);
  const balanceDue = rows.filter((i) => i.status === "sent").reduce((s, i) => s + Math.max(0, num(i.total) - num(i.paid)), 0);
  const overdue = rows.filter((i) => invoiceState(num(i.total), num(i.paid), dateStr(i.due_date), i.status) === "overdue");
  const overdueAmt = overdue.reduce((s, i) => s + Math.max(0, num(i.total) - num(i.paid)), 0);
  return (
    <CrmShell title="Invoices" subtitle="Bills, part payments and dues" saved={sp.saved} err={sp.err}>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="dark" label="Total billed" value={inr(billed)} />
        <Stat tone="accent" label="Collected" value={inr(collected)} href="/admin/crm/payments" />
        <Stat tone="warn" label="Balance due" value={inr(balanceDue)} />
        <Stat label={`Overdue (${overdue.length})`} value={inr(overdueAmt)} />
      </div>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5" open={Boolean(sp.customer || sp.new)}>
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">New invoice</summary>
        <form action={saveInvoice} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Customer *">
            <select name="customer_id" required defaultValue={sp.customer ?? ""} className={inputCls}>
              <option value="">Choose customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.business_name ? ` — ${c.business_name}` : ""}</option>)}
            </select>
          </Field>
          <Field label="Issue date"><input name="issue_date" type="date" defaultValue={today} className={inputCls} /></Field>
          <Field label="Due date"><input name="due_date" type="date" className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" defaultValue="sent" className={inputCls}>
              <option value="sent">Sent</option><option value="draft">Draft</option><option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold text-(--crm-ink)">
            <input type="checkbox" name="is_recurring" /> Monthly recurring invoice
          </label>
          {!customers.length && (
            <p className="rounded-xl bg-(--crm-warnbg) px-4 py-2.5 text-sm font-bold text-(--crm-warn) md:col-span-3">
              No customers yet — first <Link href="/admin/crm/customers?new=1" className="underline">add a customer</Link>, then create the invoice.
            </p>
          )}
          <div className="md:col-span-3"><CrmItemEditor initialGst={18} /></div>
          <div className="md:col-span-3"><Field label="Terms"><textarea name="terms" rows={2} className={inputCls} /></Field></div>
          <div><button className="btn btn-primary">Create invoice</button></div>
        </form>
      </details>
      <Table head={["Invoice", "Customer", "Date", "Total", "Paid", "Due", "Due date", "Status", ""]}>
        {rows.map((i) => (
          <tr key={i.id} className={tr}>
            <td className={td}>{i.invoice_no}{i.is_recurring ? <><br /><span className="text-xs">monthly</span></> : null}</td>
            <td className={td}>{i.customer}</td>
            <td className={td}>{dateStr(i.issue_date)}</td>
            <td className={td}>{inr(i.total)}</td>
            <td className={td}>{inr(i.paid)}</td>
            <td className={td}><strong className="text-(--crm-ink)">{inr(num(i.total) - num(i.paid))}</strong></td>
            <td className={td}>{dateStr(i.due_date) || "-"}</td>
            <td className={td}><Badge value={invoiceState(num(i.total), num(i.paid), dateStr(i.due_date), i.status)} /></td>
            <td className={td}>
              <div className="flex flex-wrap gap-1">
                <Link href={`/admin/crm/invoices/${i.id}`} className={smallBtn}>Open</Link>
                {access.isAdmin && (<form action={deleteInvoice}><input type="hidden" name="id" value={i.id} /><ConfirmButton message="Delete this invoice and its payments?" className="text-xs underline">Delete</ConfirmButton></form>)}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="mt-3 text-(--crm-dim)">No invoices yet. Open “New invoice” above, choose the customer, add the items and rates — the total is calculated for you.</p>}
    </CrmShell>
  );
}
