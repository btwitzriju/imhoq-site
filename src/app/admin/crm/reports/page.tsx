import { query } from "@/lib/db";
import { requireCrm } from "@/lib/crm-access";
import { inr, num, label } from "@/lib/crm";
import { CrmShell, Stat, Table, td, tr } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Reports() {
  await requireCrm('reports');
  const [leadTotal, leadWon, leadLost, dueTotal, billedTotal, paidTotal, customers, students] = await Promise.all([
    query<{ v: number }>("SELECT COUNT(*) AS v FROM leads"),
    query<{ v: number }>("SELECT COUNT(*) AS v FROM leads WHERE status = 'won'"),
    query<{ v: number }>("SELECT COUNT(*) AS v FROM leads WHERE status = 'lost'"),
    query<{ v: number }>(`SELECT COALESCE(SUM(i.total - COALESCE(p.paid,0)),0) AS v FROM crm_invoices i
      LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
      WHERE i.status = 'sent'`),
    query<{ v: number }>("SELECT COALESCE(SUM(total),0) AS v FROM crm_invoices WHERE status = 'sent'"),
    query<{ v: number }>("SELECT COALESCE(SUM(amount),0) AS v FROM crm_payments"),
    query<{ v: number }>("SELECT COUNT(*) AS v FROM crm_customers"),
    query<{ v: number }>("SELECT COUNT(DISTINCT user_id) AS v FROM enrollments WHERE status = 'active'"),
  ]);
  const byMonth = await query<{ ym: string; amount: number }>(
    "SELECT DATE_FORMAT(paid_on, '%Y-%m') AS ym, SUM(amount) AS amount FROM crm_payments GROUP BY ym ORDER BY ym DESC LIMIT 12"
  );
  const bySource = await query<{ source: string; n: number; won: number }>(
    "SELECT source, COUNT(*) AS n, SUM(status = 'won') AS won FROM leads GROUP BY source ORDER BY n DESC"
  );
  const byService = await query<{ service_name: string; amount: number }>(
    `SELECT it.service_name, SUM(it.amount) AS amount FROM crm_invoice_items it
     JOIN crm_invoices i ON i.id = it.invoice_id WHERE i.status = 'sent'
     GROUP BY it.service_name ORDER BY amount DESC LIMIT 15`
  );
  const total = num(leadTotal[0]?.v), won = num(leadWon[0]?.v);
  const conversion = total ? Math.round((won / total) * 100) : 0;
  const maxMonth = Math.max(1, ...byMonth.map((m) => num(m.amount)));
  return (
    <CrmShell title="Reports" subtitle="Conversion, income and dues at a glance">
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total leads" value={String(total)} />
        <Stat label="Won / lost" value={`${won} / ${num(leadLost[0]?.v)}`} />
        <Stat label="Lead conversion" value={`${conversion}%`} />
        <Stat label="Customers" value={String(num(customers[0]?.v))} />
        <Stat label="Active students" value={String(num(students[0]?.v))} />
        <Stat label="Total billed" value={inr(num(billedTotal[0]?.v))} />
        <Stat label="Total received" value={inr(num(paidTotal[0]?.v))} />
        <Stat label="Total due" value={inr(num(dueTotal[0]?.v))} />
      </div>

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Income by month</h2>
      {byMonth.length ? (
        <div className="mt-3 space-y-2">
          {byMonth.map((m) => (
            <div key={m.ym} className="flex items-center gap-3 text-sm">
              <span className="w-20 font-semibold text-(--crm-ink)">{m.ym}</span>
              <span className="h-5 rounded bg-(--crm-danger)" style={{ width: `${Math.max(2, (num(m.amount) / maxMonth) * 60)}%` }} />
              <span>{inr(m.amount)}</span>
            </div>
          ))}
        </div>
      ) : <p className="mt-3 text-(--crm-dim)">No payments recorded yet. Add payments from an invoice page and monthly income will appear here.</p>}

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Leads by source</h2>
      {bySource.length ? (
        <Table head={["Source", "Leads", "Won"]}>
          {bySource.map((r) => (
            <tr key={r.source} className={tr}><td className={td}>{label(r.source)}</td><td className={td}>{r.n}</td><td className={td}>{r.won}</td></tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No leads yet. Website enquiries land in Leads automatically; source-wise numbers will appear here.</p>}

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Billed by service</h2>
      {byService.length ? (
        <Table head={["Service", "Billed"]}>
          {byService.map((r) => (
            <tr key={r.service_name} className={tr}><td className={td}>{r.service_name}</td><td className={td}>{inr(r.amount)}</td></tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No invoices yet. Create one from Invoices and service-wise billing will appear here.</p>}
    </CrmShell>
  );
}
