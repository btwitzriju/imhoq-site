import Link from "next/link";
import { requireCrm } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { inr, num, dateStr, label } from "@/lib/crm";
import { CrmShell, Stat, Table, td, tr } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Payments() {
  const access = await requireCrm('invoices');
  const showMoney = access.isAdmin || access.can('reports');
  const rows = await query<{ id: number; amount: number; paid_on: string; method: string; transaction_id: string | null; invoice_id: number; invoice_no: string; customer: string }>(
    `SELECT p.id, p.amount, p.paid_on, p.method, p.transaction_id, p.invoice_id, i.invoice_no, c.name AS customer
     FROM crm_payments p
     JOIN crm_invoices i ON i.id = p.invoice_id
     JOIN crm_customers c ON c.id = p.customer_id
     ORDER BY p.paid_on DESC, p.id DESC LIMIT 300`
  );
  const month = num((await query<{ v: number }>(
    "SELECT COALESCE(SUM(amount),0) AS v FROM crm_payments WHERE YEAR(paid_on) = YEAR(CURDATE()) AND MONTH(paid_on) = MONTH(CURDATE())"))[0]?.v);
  const total = rows.reduce((s, r) => s + num(r.amount), 0);
  return (
    <CrmShell title="Payments" subtitle="Money received from customers">
      {showMoney && (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat label="Received this month" value={inr(month)} />
          <Stat label="Received (listed)" value={inr(total)} />
          <Stat label="Entries" value={String(rows.length)} />
        </div>
      )}
      <Table head={["Date", "Customer", "Invoice", "Amount", "Method", "Transaction ID"]}>
        {rows.map((p) => (
          <tr key={p.id} className={tr}>
            <td className={td}>{dateStr(p.paid_on)}</td><td className={td}>{p.customer}</td>
            <td className={td}><Link href={`/admin/crm/invoices/${p.invoice_id}`} className="underline">{p.invoice_no}</Link></td>
            <td className={td}>{inr(p.amount)}</td><td className={td}>{label(p.method)}</td><td className={td}>{p.transaction_id ?? ""}</td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="mt-3 text-(--crm-dim)">No payments yet. Open an <Link href="/admin/crm/invoices" className="underline">invoice</Link> and add the payment there — it will show here.</p>}
    </CrmShell>
  );
}
