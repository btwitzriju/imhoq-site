import Link from "next/link";
import { query } from "@/lib/db";
import { QUOTE_STATUSES, inr, dateStr } from "@/lib/crm";
import { saveQuotation, deleteQuotation } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Quotations({ searchParams }: { searchParams: Promise<{ customer?: string; saved?: string; err?: string }> }) {
  const sp = await searchParams;
  const rows = await query<{ id: number; quote_no: string; total: number; status: string; issue_date: string; valid_until: string | null; who: string | null }>(
    `SELECT q.id, q.quote_no, q.total, q.status, q.issue_date, q.valid_until, COALESCE(c.name, l.name) AS who
     FROM crm_quotations q
     LEFT JOIN crm_customers c ON c.id = q.customer_id
     LEFT JOIN leads l ON l.id = q.lead_id
     ORDER BY q.id DESC LIMIT 300`
  );
  const customers = await query<{ id: number; name: string; business_name: string | null }>("SELECT id, name, business_name FROM crm_customers ORDER BY name LIMIT 300");
  const leads = await query<{ id: number; name: string }>("SELECT id, name FROM leads WHERE status NOT IN ('won','lost') ORDER BY id DESC LIMIT 200");
  const today = new Date().toISOString().slice(0, 10);
  return (
    <CrmShell title="Quotations" subtitle="Price quotes you send to leads and customers" saved={sp.saved} err={sp.err}>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5" open={Boolean(sp.customer)}>
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">New quotation</summary>
        <form action={saveQuotation} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Customer">
            <select name="customer_id" defaultValue={sp.customer ?? ""} className={inputCls}>
              <option value="">Choose customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.business_name ? ` — ${c.business_name}` : ""}</option>)}
            </select>
          </Field>
          <Field label="Or lead">
            <select name="lead_id" className={inputCls}>
              <option value="">Choose lead</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Status"><select name="status" defaultValue="draft" className={inputCls}><Options values={QUOTE_STATUSES} current="draft" /></select></Field>
          <Field label="Issue date"><input name="issue_date" type="date" defaultValue={today} className={inputCls} /></Field>
          <Field label="Valid until"><input name="valid_until" type="date" className={inputCls} /></Field>
          <Field label="Discount (₹)"><input name="discount" type="number" min="0" step="any" defaultValue="0" className={inputCls} /></Field>
          <Field label="GST % (0 if none)"><input name="gst_percent" type="number" min="0" max="100" step="any" defaultValue="0" className={inputCls} /></Field>
          <div className="md:col-span-3">
            <Field label="Items — one per line: Service | description | quantity | rate">
              <textarea name="items" rows={4} required placeholder={"Website design | 5 pages, mobile friendly | 1 | 15000\nMonthly marketing | Facebook page + ads | 1 | 8000"} className={inputCls} />
            </Field>
          </div>
          <div className="md:col-span-3"><Field label="Terms"><textarea name="terms" rows={2} className={inputCls} /></Field></div>
          <div><button className="btn btn-primary">Create quotation</button></div>
        </form>
      </details>
      <Table head={["Quotation", "For", "Date", "Valid until", "Total", "Status", ""]}>
        {rows.map((q) => (
          <tr key={q.id} className={tr}>
            <td className={td}>{q.quote_no}</td><td className={td}>{q.who ?? "-"}</td>
            <td className={td}>{dateStr(q.issue_date)}</td><td className={td}>{dateStr(q.valid_until) || "-"}</td>
            <td className={td}>{inr(q.total)}</td><td className={td}><Badge value={q.status} /></td>
            <td className={td}>
              <div className="flex flex-wrap gap-1">
                <Link href={`/admin/crm/quotations/${q.id}`} className={smallBtn}>Open</Link>
                <form action={deleteQuotation}><input type="hidden" name="id" value={q.id} /><ConfirmButton message="Delete this quotation?" className="text-xs underline">Delete</ConfirmButton></form>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="mt-3">No quotations yet.</p>}
    </CrmShell>
  );
}
