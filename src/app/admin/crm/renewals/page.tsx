import Link from "next/link";
import { requireCrm, requireCrmAdmin } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { inr, dateStr, waChat } from "@/lib/crm";
import { saveRenewal, deleteRenewal } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Table, td, tr, inputCls, smallBtn, waBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Renewals({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; err?: string }> }) {
  const access = await requireCrm('renewals');
  const sp = await searchParams;
  const rows = await query<{ id: number; service_name: string; start_on: string | null; expiry_on: string; amount: number; status: string; notes: string | null; customer_id: number | null; customer: string | null; phone: string | null; days_left: number }>(
    `SELECT r.id, r.service_name, r.start_on, r.expiry_on, r.amount, r.status, r.notes, r.customer_id,
       c.name AS customer, c.phone, DATEDIFF(r.expiry_on, CURDATE()) AS days_left
     FROM crm_renewals r LEFT JOIN crm_customers c ON c.id = r.customer_id
     ORDER BY (r.status <> 'active'), r.expiry_on LIMIT 300`
  );
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const editing = sp.edit ? rows.find((r) => r.id === Number(sp.edit)) : undefined;
  return (
    <CrmShell title="Renewals" subtitle="Hosting, domain and service renewals" saved={sp.saved} err={sp.err}>
      <p className="mt-2">Domain, hosting, maintenance and monthly packages. Expiring within 30 days is highlighted.</p>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5" open={Boolean(editing)}>
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">{editing ? `Edit renewal: ${editing.service_name}` : "Add a renewal"}</summary>
        <form action={saveRenewal} className="mt-4 grid gap-4 md:grid-cols-3">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <Field label="Service *"><input name="service_name" required placeholder="Domain imhoq.com / Hosting / Monthly marketing" defaultValue={editing?.service_name ?? ""} className={inputCls} /></Field>
          <Field label="Customer">
            <select name="customer_id" defaultValue={editing?.customer_id ?? ""} className={inputCls}>
              <option value="">No customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Amount (₹)"><input name="amount" type="number" min="0" step="any" defaultValue={editing?.amount ?? 0} className={inputCls} /></Field>
          <Field label="Start date"><input name="start_on" type="date" defaultValue={dateStr(editing?.start_on)} className={inputCls} /></Field>
          <Field label="Expiry date *"><input name="expiry_on" type="date" required defaultValue={dateStr(editing?.expiry_on)} className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={editing?.status ?? "active"} className={inputCls}>
              <option value="active">Active</option><option value="renewed">Renewed</option><option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} defaultValue={editing?.notes ?? ""} className={inputCls} /></Field>
          <div className="flex items-end gap-2">
            <button className="btn btn-primary">{editing ? "Save renewal" : "Add renewal"}</button>
            {editing && <Link href="/admin/crm/renewals" className="btn">Cancel</Link>}
          </div>
        </form>
      </details>
      <Table head={["Service", "Customer", "Expiry", "Days left", "Amount", "Status", ""]}>
        {rows.map((r) => {
          const soon = r.status === "active" && r.days_left <= 30;
          const wa = soon ? waChat(r.phone, `Hello ${r.customer ?? ""}, your ${r.service_name} expires on ${dateStr(r.expiry_on)}. Shall I renew it for ${inr(r.amount)}? - Imdadul Hoque Riju, ImHoq`) : null;
          return (
            <tr key={r.id} className={tr}>
              <td className={td}><strong className="text-(--crm-ink)">{r.service_name}</strong>{r.notes && <><br /><span className="text-xs">{r.notes}</span></>}</td>
              <td className={td}>{r.customer ?? "-"}</td>
              <td className={td}>{dateStr(r.expiry_on)}</td>
              <td className={td}>{r.status === "active" ? (r.days_left < 0 ? <span className="font-bold text-(--crm-warn)">{Math.abs(r.days_left)} days overdue</span> : soon ? <span className="font-bold text-(--crm-warn)">{r.days_left} days</span> : `${r.days_left} days`) : "-"}</td>
              <td className={td}>{inr(r.amount)}</td>
              <td className={td}><Badge value={r.status} /></td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  {wa && <a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp reminder</a>}
                  <Link href={`/admin/crm/renewals?edit=${r.id}`} className={smallBtn}>Edit</Link>
                  {access.isAdmin && (<form action={deleteRenewal}><input type="hidden" name="id" value={r.id} /><ConfirmButton message="Delete this renewal?" className="text-xs underline">Delete</ConfirmButton></form>)}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
      {!rows.length && <p className="mt-3 text-(--crm-dim)">No renewals yet. Add domain, hosting or monthly-service renewals above so expiry reminders show on the dashboard.</p>}
    </CrmShell>
  );
}
