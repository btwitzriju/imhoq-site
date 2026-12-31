import Link from "next/link";
import { requireCrm } from "@/lib/crm-access";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { inr, num, dateStr, invoiceState, waChat } from "@/lib/crm";
import { saveCustomer } from "@/lib/crm-actions";
import { CrmShell, Badge, Field, Table, td, tr, inputCls, smallBtn, Stat, waBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  const access = await requireCrm('customers');
  const { id } = await params;
  const sp = await searchParams;
  const cid = Number(id);
  const c = (await query<Record<string, unknown>>("SELECT * FROM crm_customers WHERE id = ?", [cid]))[0];
  if (!c) notFound();
  const [quotes, invoices, projects, renewals, followups, clientUsers] = await Promise.all([
    query<{ id: number; quote_no: string; total: number; status: string; issue_date: string }>(
      "SELECT id, quote_no, total, status, issue_date FROM crm_quotations WHERE customer_id = ? ORDER BY id DESC", [cid]),
    query<{ id: number; invoice_no: string; total: number; paid: number; due_date: string; status: string }>(
      `SELECT i.id, i.invoice_no, i.total, i.due_date, i.status, COALESCE(p.paid,0) AS paid
       FROM crm_invoices i LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
       WHERE i.customer_id = ? ORDER BY i.id DESC`, [cid]),
    query<{ id: number; name: string; status: string; deadline: string | null; value: number }>(
      "SELECT id, name, status, deadline, value FROM crm_projects WHERE customer_id = ? ORDER BY id DESC", [cid]),
    query<{ id: number; service_name: string; expiry_on: string; amount: number; status: string }>(
      "SELECT id, service_name, expiry_on, amount, status FROM crm_renewals WHERE customer_id = ? ORDER BY expiry_on", [cid]),
    query<{ id: number; type: string; due_on: string; status: string; notes: string | null }>(
      "SELECT id, type, due_on, status, notes FROM crm_followups WHERE customer_id = ? ORDER BY due_on DESC LIMIT 20", [cid]),
    query<{ id: number; full_name: string; email: string }>("SELECT id, full_name, email FROM users WHERE role = 'client' ORDER BY full_name LIMIT 200"),
  ]);
  const billed = invoices.filter((i) => i.status === "sent").reduce((s, i) => s + num(i.total), 0);
  const paid = invoices.reduce((s, i) => s + num(i.paid), 0);
  const wa = waChat(c.phone as string, `Hello ${c.name}, this is Imdadul Hoque Riju from imhoq.`);
  const s = (k: string) => (c[k] == null ? "" : String(c[k]));

  return (
    <CrmShell title={String(c.name)} saved={sp.saved} err={sp.err}>
      <p className="mt-2">
        {s("business_name")}{s("city") ? ` · ${s("city")}` : ""}{s("phone") ? ` · ${s("phone")}` : ""}{s("email") ? ` · ${s("email")}` : ""}
        {wa && <> · <a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a></>}
        {access.isAdmin && c.user_id ? <> · <Link href={`/admin/clients/${c.user_id}`} className="underline">Client area files</Link></> : null}
      </p>
      {(access.isAdmin || access.can('reports')) && (
        <div className="mt-5 grid grid-cols-3 gap-3">
          <Stat label="Billed" value={inr(billed)} />
          <Stat label="Paid" value={inr(paid)} />
          <Stat label="Due" value={inr(billed - paid)} />
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {access.can('quotations') && <Link href={`/admin/crm/quotations?customer=${cid}`} className="btn">New quotation</Link>}
        {access.can('invoices') && <Link href={`/admin/crm/invoices?customer=${cid}`} className="btn btn-primary">New invoice</Link>}
        {access.can('projects') && <Link href="/admin/crm/projects" className="btn">New project</Link>}
      </div>

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Invoices</h2>
      {invoices.length ? (
        <Table head={["Invoice", "Total", "Paid", "Due", "Due date", "Status", ""]}>
          {invoices.map((i) => (
            <tr key={i.id} className={tr}>
              <td className={td}>{i.invoice_no}</td><td className={td}>{inr(i.total)}</td><td className={td}>{inr(i.paid)}</td>
              <td className={td}>{inr(num(i.total) - num(i.paid))}</td><td className={td}>{dateStr(i.due_date) || "-"}</td>
              <td className={td}><Badge value={invoiceState(num(i.total), num(i.paid), dateStr(i.due_date), i.status)} /></td>
              <td className={td}><Link href={`/admin/crm/invoices/${i.id}`} className={smallBtn}>Open</Link></td>
            </tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No invoices yet.{access.can('invoices') && <> Press “New invoice” above to bill this customer.</>}</p>}

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Quotations</h2>
      {quotes.length ? (
        <Table head={["Quotation", "Date", "Total", "Status", ""]}>
          {quotes.map((q) => (
            <tr key={q.id} className={tr}>
              <td className={td}>{q.quote_no}</td><td className={td}>{dateStr(q.issue_date)}</td><td className={td}>{inr(q.total)}</td>
              <td className={td}><Badge value={q.status} /></td>
              <td className={td}><Link href={`/admin/crm/quotations/${q.id}`} className={smallBtn}>Open</Link></td>
            </tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No quotations yet.{access.can('quotations') && <> Press “New quotation” above to send a price quote.</>}</p>}

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Projects</h2>
      {projects.length ? (
        <Table head={["Project", "Status", "Deadline", "Value", ""]}>
          {projects.map((p) => (
            <tr key={p.id} className={tr}>
              <td className={td}>{p.name}</td><td className={td}><Badge value={p.status} /></td>
              <td className={td}>{dateStr(p.deadline) || "-"}</td><td className={td}>{inr(p.value)}</td>
              <td className={td}><Link href={`/admin/crm/projects/${p.id}`} className={smallBtn}>Open</Link></td>
            </tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No projects yet.{access.can('projects') && <> Press “New project” above to track work for this customer.</>}</p>}

      {renewals.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Renewals</h2>
          <Table head={["Service", "Expiry", "Amount", "Status"]}>
            {renewals.map((r) => (
              <tr key={r.id} className={tr}>
                <td className={td}>{r.service_name}</td><td className={td}>{dateStr(r.expiry_on)}</td>
                <td className={td}>{inr(r.amount)}</td><td className={td}><Badge value={r.status} /></td>
              </tr>
            ))}
          </Table>
        </>
      )}
      {followups.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Follow-ups</h2>
          <Table head={["Date", "Type", "Status", "Notes"]}>
            {followups.map((f) => (
              <tr key={f.id} className={tr}>
                <td className={td}>{dateStr(f.due_on)}</td><td className={td}>{f.type}</td>
                <td className={td}><Badge value={f.status} /></td><td className={td}>{f.notes ?? ""}</td>
              </tr>
            ))}
          </Table>
        </>
      )}

      <details className="mt-10 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Edit customer</summary>
        <form action={saveCustomer} className="mt-4 grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={cid} />
          <Field label="Name *"><input name="name" required defaultValue={s("name")} className={inputCls} /></Field>
          <Field label="Business name"><input name="business_name" defaultValue={s("business_name")} className={inputCls} /></Field>
          <Field label="Phone / WhatsApp"><input name="phone" defaultValue={s("phone")} className={inputCls} /></Field>
          <Field label="Email"><input name="email" type="email" defaultValue={s("email")} className={inputCls} /></Field>
          <Field label="City"><input name="city" defaultValue={s("city")} className={inputCls} /></Field>
          <Field label="GST number"><input name="gst_number" defaultValue={s("gst_number")} className={inputCls} /></Field>
          <Field label="Address"><textarea name="address" rows={2} defaultValue={s("address")} className={inputCls} /></Field>
          <Field label="Website"><input name="website" defaultValue={s("website")} className={inputCls} /></Field>
          <Field label="Facebook page"><input name="facebook_page" defaultValue={s("facebook_page")} className={inputCls} /></Field>
          <Field label="Tags"><input name="tags" defaultValue={s("tags")} className={inputCls} /></Field>
          <Field label="Link client login (optional)">
            <select name="user_id" defaultValue={c.user_id ? String(c.user_id) : ""} className={inputCls}>
              <option value="">No login linked</option>
              {clientUsers.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} defaultValue={s("notes")} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Save customer</button></div>
        </form>
      </details>
    </CrmShell>
  );
}
