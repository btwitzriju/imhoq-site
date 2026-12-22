import Link from "next/link";
import { query } from "@/lib/db";
import { inr, num, dateStr, label } from "@/lib/crm";
import { CrmShell, Stat, Badge, Table, td, tr } from "@/components/crm-ui";
export const metadata = { title: "CRM | ImHoq" };
export const dynamic = "force-dynamic";

const one = async (sql: string) => num((await query<{ v: number }>(sql))[0]?.v);

export default async function CrmDashboard({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const sp = await searchParams;
  let body: React.ReactNode;
  try {
    const [newLeads, followDue, followOverdue, dueAmount, monthIncome, activeStudents, openTasks, overdueTasks, renewSoon] = await Promise.all([
      one("SELECT COUNT(*) AS v FROM leads WHERE status = 'new'"),
      one("SELECT COUNT(*) AS v FROM crm_followups WHERE status = 'pending' AND due_on = CURDATE()"),
      one("SELECT COUNT(*) AS v FROM crm_followups WHERE status = 'pending' AND due_on < CURDATE()"),
      one(`SELECT COALESCE(SUM(i.total - COALESCE(p.paid,0)),0) AS v FROM crm_invoices i
           LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
           WHERE i.status = 'sent'`),
      one("SELECT COALESCE(SUM(amount),0) AS v FROM crm_payments WHERE YEAR(paid_on) = YEAR(CURDATE()) AND MONTH(paid_on) = MONTH(CURDATE())"),
      one("SELECT COUNT(DISTINCT user_id) AS v FROM enrollments WHERE status = 'active'"),
      one("SELECT COUNT(*) AS v FROM crm_team_tasks WHERE status IN ('todo','in_progress','blocked')"),
      one("SELECT COUNT(*) AS v FROM crm_team_tasks WHERE status IN ('todo','in_progress','blocked') AND due_on < CURDATE()"),
      one("SELECT COUNT(*) AS v FROM crm_renewals WHERE status = 'active' AND expiry_on BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)"),
    ]);
    const pipeline = await query<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM leads GROUP BY status");
    const dueInvoices = await query<{ id: number; invoice_no: string; total: number; paid: number; due_date: string; customer: string }>(
      `SELECT i.id, i.invoice_no, i.total, COALESCE(p.paid,0) AS paid, i.due_date, c.name AS customer
       FROM crm_invoices i JOIN crm_customers c ON c.id = i.customer_id
       LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
       WHERE i.status = 'sent' AND i.total > COALESCE(p.paid,0)
       ORDER BY i.due_date IS NULL, i.due_date LIMIT 10`);
    body = (
      <>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="New leads" value={String(newLeads)} href="/admin/crm/leads?status=new" />
          <Stat label="Follow-ups due today" value={String(followDue)} href="/admin/crm/followups" />
          <Stat label="Overdue follow-ups" value={String(followOverdue)} href="/admin/crm/followups" />
          <Stat label="Payment due (total)" value={inr(dueAmount)} href="/admin/crm/invoices" />
          <Stat label="Income this month" value={inr(monthIncome)} href="/admin/crm/payments" />
          <Stat label="Active students" value={String(activeStudents)} href="/admin/students" />
          <Stat label="Team open tasks" value={`${openTasks}${overdueTasks ? ` (${overdueTasks} overdue)` : ""}`} href="/admin/crm/team" />
          <Stat label="Renewals in 30 days" value={String(renewSoon)} href="/admin/crm/renewals" />
        </div>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">Lead pipeline</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {pipeline.length ? pipeline.map((p) => (
            <Link key={p.status} href={`/admin/crm/leads?status=${p.status}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink">
              {label(p.status)}: {p.n}
            </Link>
          )) : <p>No leads yet. Website enquiry and popup leads will appear here automatically.</p>}
        </div>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">Invoices waiting for payment</h2>
        {dueInvoices.length ? (
          <Table head={["Invoice", "Customer", "Total", "Paid", "Due", "Due date", ""]}>
            {dueInvoices.map((i) => (
              <tr key={i.id} className={tr}>
                <td className={td}>{i.invoice_no}</td><td className={td}>{i.customer}</td>
                <td className={td}>{inr(i.total)}</td><td className={td}>{inr(i.paid)}</td>
                <td className={td}><strong className="text-ink">{inr(num(i.total) - num(i.paid))}</strong></td>
                <td className={td}>{dateStr(i.due_date) || "-"}{dateStr(i.due_date) && dateStr(i.due_date) < new Date().toISOString().slice(0, 10) ? <> <Badge value="overdue" /></> : null}</td>
                <td className={td}><Link href={`/admin/crm/invoices/${i.id}`} className="underline">Open</Link></td>
              </tr>
            ))}
          </Table>
        ) : <p className="mt-3">Nothing due. </p>}
      </>
    );
  } catch {
    body = (
      <div className="mt-6 rounded-2xl border border-ember p-5">
        <p className="font-semibold text-ink">CRM tables are not in the database yet.</p>
        <p className="mt-2">Run <code>database/update-3-crm.sql</code> once in phpMyAdmin (SQL tab), then reload this page. Take a database backup first.</p>
      </div>
    );
  }
  return <CrmShell title="CRM" saved={sp.saved} err={sp.err}>{body}</CrmShell>;
}
