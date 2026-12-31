import Link from "next/link";
import { requireCrm } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { inr, num, waChat } from "@/lib/crm";
import { saveCustomer, deleteCustomer } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Field, Table, td, tr, inputCls, smallBtn, waBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

type Cust = { id: number; name: string; business_name: string | null; phone: string | null; email: string | null; city: string | null; billed: number; paid: number; user_id: number | null };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; new?: string; saved?: string; err?: string }> }) {
  const access = await requireCrm('customers');
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const like = `%${q}%`;
  const rows = await query<Cust>(
    `SELECT c.id, c.name, c.business_name, c.phone, c.email, c.city, c.user_id,
       COALESCE((SELECT SUM(total) FROM crm_invoices i WHERE i.customer_id = c.id AND i.status = 'sent'),0) AS billed,
       COALESCE((SELECT SUM(amount) FROM crm_payments p WHERE p.customer_id = c.id),0) AS paid
     FROM crm_customers c
     WHERE (? = '' OR c.name LIKE ? OR c.business_name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)
     ORDER BY c.id DESC LIMIT 300`,
    [q, like, like, like, like]
  );
  const clientUsers = await query<{ id: number; full_name: string; email: string }>(
    "SELECT id, full_name, email FROM users WHERE role = 'client' ORDER BY full_name LIMIT 200"
  );
  return (
    <CrmShell title="Customers" subtitle="Business clients only — students are separate" saved={sp.saved} err={sp.err}>
      <p className="mt-2">Business clients only.{access.isAdmin && <> Course students are separate, in <Link href="/admin/students" className="underline">Students</Link>.</>}</p>
      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, business, phone, email" className="w-full max-w-md rounded-xl border border-(--crm-border) bg-(--crm-surface) px-4 py-2.5 text-(--crm-ink)" />
        <button className="btn">Search</button>
      </form>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5" open={Boolean(sp.new)}>
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Add a customer</summary>
        <form action={saveCustomer} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Name *"><input name="name" required className={inputCls} /></Field>
          <Field label="Business name"><input name="business_name" className={inputCls} /></Field>
          <Field label="Phone / WhatsApp"><input name="phone" type="tel" inputMode="tel" placeholder="10-digit mobile number" className={inputCls} /></Field>
          <Field label="Email"><input name="email" type="email" className={inputCls} /></Field>
          <Field label="City"><input name="city" className={inputCls} /></Field>
          <Field label="GST number (if customer has one)"><input name="gst_number" placeholder="Shown on their invoice" className={inputCls} /></Field>
          <Field label="Address"><textarea name="address" rows={2} className={inputCls} /></Field>
          <Field label="Website"><input name="website" className={inputCls} /></Field>
          <Field label="Facebook page"><input name="facebook_page" className={inputCls} /></Field>
          <Field label="Tags"><input name="tags" placeholder="VIP, Monthly client" className={inputCls} /></Field>
          <Field label="Link client login (optional)">
            <select name="user_id" className={inputCls}>
              <option value="">No login linked</option>
              {clientUsers.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Add customer</button></div>
        </form>
      </details>
      <Table head={["Customer", "Contact", "Billed", "Paid", "Due", ""]}>
        {rows.map((c) => {
          const wa = waChat(c.phone, `Hello ${c.name}, this is Imdadul Hoque Riju from imhoq.`);
          return (
            <tr key={c.id} className={tr}>
              <td className={td}><strong className="text-(--crm-ink)">{c.name}</strong>{c.business_name && <><br />{c.business_name}</>}{c.city && <><br /><span className="text-xs">{c.city}</span></>}</td>
              <td className={td}>{c.phone}{c.email && <><br />{c.email}</>}{wa && <><br /><a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a></>}</td>
              <td className={td}>{inr(c.billed)}</td>
              <td className={td}>{inr(c.paid)}</td>
              <td className={td}><strong className="text-(--crm-ink)">{inr(num(c.billed) - num(c.paid))}</strong></td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  <Link href={`/admin/crm/customers/${c.id}`} className={smallBtn}>Open</Link>
                  {access.isAdmin && (<form action={deleteCustomer}><input type="hidden" name="id" value={c.id} /><ConfirmButton message="Delete this customer and their invoices?" className="text-xs underline">Delete</ConfirmButton></form>)}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
      {!rows.length && <p className="mt-3">No customers yet. Convert a won lead or add one above.</p>}
    </CrmShell>
  );
}
