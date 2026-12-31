import Link from "next/link";
import { query } from "@/lib/db";
import { requireCrm, messagesUnread } from "@/lib/crm-access";
import { inr, num, dateStr, label, LEAD_STATUSES, waChat } from "@/lib/crm";
import { CrmShell, Stat, Badge, Empty, Avatar, waBtn } from "@/components/crm-ui";
export const metadata = { title: "CRM | imhoq" };
export const dynamic = "force-dynamic";

// One missing table/column must never blank the whole dashboard.
const one = async (sql: string) => { try { return num((await query<{ v: number }>(sql))[0]?.v); } catch { return 0; } };
const rows = async <T,>(sql: string): Promise<T[]> => { try { return await query<T>(sql); } catch { return []; } };

export default async function CrmDashboard({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string; denied?: string }> }) {
  const sp = await searchParams;
  const access = await requireCrm();
  const can = access.can;
  const showMoney = access.isAdmin || can("reports");
  let body: React.ReactNode;
  try {
    const [followToday, followOverdue, dueAmount, newLeadsToday, monthIncome,
      customers, activeStudents, teamMembers, openTasks, overdueTasks, renewSoon] = await Promise.all([
      one("SELECT COUNT(*) AS v FROM crm_followups WHERE status = 'pending' AND due_on = CURDATE()"),
      one("SELECT COUNT(*) AS v FROM crm_followups WHERE status = 'pending' AND due_on < CURDATE()"),
      one(`SELECT COALESCE(SUM(i.total - COALESCE(p.paid,0)),0) AS v FROM crm_invoices i
           LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
           WHERE i.status = 'sent'`),
      one("SELECT COUNT(*) AS v FROM leads WHERE DATE(created_at) = CURDATE()"),
      one("SELECT COALESCE(SUM(amount),0) AS v FROM crm_payments WHERE YEAR(paid_on) = YEAR(CURDATE()) AND MONTH(paid_on) = MONTH(CURDATE())"),
      one("SELECT COUNT(*) AS v FROM crm_customers"),
      one("SELECT COUNT(DISTINCT user_id) AS v FROM enrollments WHERE status = 'active'"),
      one("SELECT COUNT(*) AS v FROM crm_team_members WHERE status = 'active'"),
      one("SELECT COUNT(*) AS v FROM crm_team_tasks WHERE status IN ('todo','in_progress','blocked')"),
      one("SELECT COUNT(*) AS v FROM crm_team_tasks WHERE status IN ('todo','in_progress','blocked') AND due_on < CURDATE()"),
      one("SELECT COUNT(*) AS v FROM crm_renewals WHERE status = 'active' AND expiry_on BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)"),
    ]);
    const [totalBilled, totalCollected, monthBilled, gstBilled, teamPaidTotal, teamPaidMonth, totalLeads, activeProjects, quotePending] = await Promise.all([
      one("SELECT COALESCE(SUM(total),0) AS v FROM crm_invoices WHERE status = 'sent'"),
      one("SELECT COALESCE(SUM(amount),0) AS v FROM crm_payments"),
      one("SELECT COALESCE(SUM(total),0) AS v FROM crm_invoices WHERE status = 'sent' AND YEAR(issue_date) = YEAR(CURDATE()) AND MONTH(issue_date) = MONTH(CURDATE())"),
      one("SELECT COALESCE(SUM(gst_amount),0) AS v FROM crm_invoices WHERE status = 'sent'"),
      one("SELECT COALESCE(SUM(amount),0) AS v FROM crm_team_payments"),
      one("SELECT COALESCE(SUM(amount),0) AS v FROM crm_team_payments WHERE YEAR(paid_on) = YEAR(CURDATE()) AND MONTH(paid_on) = MONTH(CURDATE())"),
      one("SELECT COUNT(*) AS v FROM leads"),
      one("SELECT COUNT(*) AS v FROM crm_projects WHERE status IN ('not_started','in_progress','waiting_client','review')"),
      one("SELECT COALESCE(SUM(total),0) AS v FROM crm_quotations WHERE status = 'sent'"),
    ]);
    const pipeline = await rows<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM leads GROUP BY status");
    const pipeMap = new Map(pipeline.map((p) => [p.status, num(p.n)]));
    const pipeMax = Math.max(1, ...LEAD_STATUSES.map((s) => pipeMap.get(s) ?? 0));
    const todays = await rows<{ id: number; title: string; type: string; due_on: string; phone: string | null; who: string | null }>(
      `SELECT f.id, f.title, f.type, f.due_on, COALESCE(c.phone, l.phone) AS phone, COALESCE(c.name, l.name) AS who
       FROM crm_followups f
       LEFT JOIN crm_customers c ON c.id = f.customer_id
       LEFT JOIN leads l ON l.id = f.lead_id
       WHERE f.status = 'pending' AND f.due_on <= CURDATE()
       ORDER BY f.due_on LIMIT 8`);
    const overdueInvoices = await rows<{ id: number; invoice_no: string; total: number; paid: number; due_date: string; customer: string }>(
      `SELECT i.id, i.invoice_no, i.total, COALESCE(p.paid,0) AS paid, i.due_date, c.name AS customer
       FROM crm_invoices i JOIN crm_customers c ON c.id = i.customer_id
       LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM crm_payments GROUP BY invoice_id) p ON p.invoice_id = i.id
       WHERE i.status = 'sent' AND i.total > COALESCE(p.paid,0) AND i.due_date IS NOT NULL AND i.due_date < CURDATE()
       ORDER BY i.due_date LIMIT 8`);
    const renewals = await rows<{ id: number; service_name: string; expiry_on: string; amount: number; customer: string }>(
      `SELECT r.id, r.service_name, r.expiry_on, r.amount, c.name AS customer
       FROM crm_renewals r JOIN crm_customers c ON c.id = r.customer_id
       WHERE r.status = 'active' AND r.expiry_on BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
       ORDER BY r.expiry_on LIMIT 8`);
    const unreadMsgs = await messagesUnread(access);
    const latestNotice = (await rows<{ title: string; body: string; created_at: string }>(
      "SELECT title, body, created_at FROM crm_notices ORDER BY id DESC LIMIT 1"))[0] ?? null;
    const today = new Date().toISOString().slice(0, 10);
    body = (
      <>
        <nav aria-label="Quick actions" className="no-print mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {([
            ["+ New Invoice", "/admin/crm/invoices?new=1", "invoices"],
            ["+ New Quotation", "/admin/crm/quotations?new=1", "quotations"],
            ["+ New Lead", "/admin/crm/leads?new=1", "leads"],
            ["+ New Customer", "/admin/crm/customers?new=1", "customers"],
          ] as const).filter(([, , perm]) => can(perm)).map(([l, href]) => (
            <Link key={href} href={href} className="btn btn-primary justify-center !py-3 text-center">{l}</Link>
          ))}
        </nav>
        {(!access.isAdmin || unreadMsgs > 0) && (
          <Link href="/admin/crm/messages" className="crm-card mt-4 block hover:bg-(--crm-surface2)">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Messages &amp; Notices</h2>
              {unreadMsgs > 0 && <span className="rounded-full bg-[#e11423] px-2.5 py-0.5 text-xs font-extrabold text-white">{unreadMsgs} new</span>}
            </div>
            {access.isAdmin ? (
              <p className="mt-1 text-sm text-(--crm-dim)">Team member-der {unreadMsgs} ta notun message ache. Tap kore poro ar reply dao.</p>
            ) : latestNotice ? (
              <p className="mt-1 text-sm text-(--crm-dim)"><strong className="text-(--crm-ink)">Latest notice:</strong> {latestNotice.title} — {latestNotice.body.slice(0, 120)}{latestNotice.body.length > 120 ? "…" : ""}</p>
            ) : (
              <p className="mt-1 text-sm text-(--crm-dim)">Admin-ke message korte ba notice dekhte ekhane tap koro.</p>
            )}
          </Link>
        )}
        {showMoney && (<section className="crm-card mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-(--crm-ink)">Total Hisab</h2>
            <Link href="/admin/crm/reports" className="text-sm font-bold text-(--crm-accent)">Full report</Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Total billed" value={inr(totalBilled)} href="/admin/crm/invoices" />
            <Stat tone="accent" label="Total collected" value={inr(totalCollected)} href="/admin/crm/payments" />
            <Stat tone="warn" label="Balance due" value={inr(dueAmount)} href="/admin/crm/invoices" />
            <Stat label="GST billed" value={inr(gstBilled)} href="/admin/crm/invoices" />
            <Stat label="Billed this month" value={inr(monthBilled)} href="/admin/crm/invoices" />
            <Stat tone="accent" label="Collected this month" value={inr(monthIncome)} href="/admin/crm/payments" />
            <Stat label="Team paid (total)" value={inr(teamPaidTotal)} href="/admin/crm/team" />
            <Stat label="Team paid this month" value={inr(teamPaidMonth)} href="/admin/crm/team" />
            <Stat label="Total leads" value={String(totalLeads)} href="/admin/crm/leads" />
            <Stat label="Customers" value={String(customers)} href="/admin/crm/customers" />
            <Stat label="Active projects" value={String(activeProjects)} href="/admin/crm/projects" />
            <Stat label="Quotation pending" value={inr(quotePending)} href="/admin/crm/quotations" />
          </div>
        </section>)}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat tone="dark" label="Follow-ups due" value={String(followToday + followOverdue)} href="/admin/crm/followups" />
          {showMoney && <Stat tone="warn" label="Payment due" value={inr(dueAmount)} href="/admin/crm/invoices" />}
          <Stat label="New leads today" value={String(newLeadsToday)} href="/admin/crm/leads?status=new" />
          {showMoney && <Stat tone="accent" label="Income this month" value={inr(monthIncome)} href="/admin/crm/payments" />}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-3">
          {([
            ["Customers", customers, "/admin/crm/customers", can("customers")],
            ["Students", activeStudents, "/admin/students", access.isAdmin],
            ["Team", teamMembers, "/admin/crm/team", access.isAdmin],
          ] as const).filter(([, , , show]) => show).map(([l, v, href]) => (
            <Link key={l as string} href={href as string} className="crm-card block text-center hover:bg-(--crm-surface2)">
              <div className="crm-num text-2xl font-extrabold text-(--crm-ink)">{v as number}</div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-(--crm-dim)">{l as string}</div>
              {l === "Team" && openTasks > 0 && (
                <div className="mt-1 text-xs font-semibold text-(--crm-dim)">{openTasks} open tasks{overdueTasks ? ` · ${overdueTasks} overdue` : ""}</div>
              )}
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {can("followups") && (<section className="crm-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Today&apos;s follow-ups</h2>
              <Link href="/admin/crm/followups" className="text-sm font-bold text-(--crm-accent)">View all</Link>
            </div>
            {todays.length ? (
              <ul className="mt-3 space-y-2">
                {todays.map((f) => {
                  const wa = waChat(f.phone, `Hi ${f.who ?? ""}, following up from imhoq.`);
                  return (
                    <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-(--crm-surface2) p-3.5">
                      <Avatar name={f.who ?? f.title} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold text-(--crm-ink)">{f.title}</div>
                        <div className="text-xs text-(--crm-dim)">{f.who ?? ""} · {label(f.type)} · {dateStr(f.due_on)}{dateStr(f.due_on) < today ? " (overdue)" : ""}</div>
                      </div>
                      {wa && <a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a>}
                    </li>
                  );
                })}
              </ul>
            ) : <Empty>No follow-ups due. Add one from a lead or customer.</Empty>}
          </section>)}

          {can("leads") && (<section className="crm-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Lead pipeline</h2>
              <Link href="/admin/crm/leads" className="text-sm font-bold text-(--crm-accent)">View all</Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {LEAD_STATUSES.map((s) => {
                const n = pipeMap.get(s) ?? 0;
                return (
                  <Link key={s} href={`/admin/crm/leads?status=${s}`} className="block">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-(--crm-ink)">{label(s)}</span>
                      <span className="crm-num font-extrabold text-(--crm-ink)">{n}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-(--crm-surface2)">
                      <div className="h-2 rounded-full bg-(--crm-accent)" style={{ width: `${Math.round((n / pipeMax) * 100)}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>)}

          {can("invoices") && (<section className="crm-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Overdue invoices</h2>
              <Link href="/admin/crm/invoices" className="text-sm font-bold text-(--crm-accent)">View all</Link>
            </div>
            {overdueInvoices.length ? (
              <ul className="mt-3 space-y-2">
                {overdueInvoices.map((i) => (
                  <li key={i.id}>
                    <Link href={`/admin/crm/invoices/${i.id}`} className="flex items-center gap-3 rounded-2xl bg-(--crm-surface2) p-3.5 hover:bg-(--crm-soft)">
                      <Avatar name={i.customer} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold text-(--crm-ink)">{i.customer}</div>
                        <div className="text-xs text-(--crm-dim)">{i.invoice_no} · due {dateStr(i.due_date)}</div>
                      </div>
                      <span className="crm-num font-extrabold text-(--crm-danger)">{inr(num(i.total) - num(i.paid))}</span>
                      <Badge value="overdue" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Empty>Nothing overdue. Team tasks due today will show here.</Empty>}
          </section>)}

          {can("renewals") && (<section className="crm-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Renewals in 30 days{renewSoon ? ` (${renewSoon})` : ""}</h2>
              <Link href="/admin/crm/renewals" className="text-sm font-bold text-(--crm-accent)">View all</Link>
            </div>
            {renewals.length ? (
              <ul className="mt-3 space-y-2">
                {renewals.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-(--crm-surface2) p-3.5">
                    <Avatar name={r.customer} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold text-(--crm-ink)">{r.service_name}</div>
                      <div className="text-xs text-(--crm-dim)">{r.customer} · expires {dateStr(r.expiry_on)}</div>
                    </div>
                    <span className="crm-num font-extrabold text-(--crm-ink)">{inr(r.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <Empty>No renewals coming up in the next 30 days.</Empty>}
          </section>)}
        </div>
      </>
    );
  } catch {
    body = (
      <div className="mt-6 rounded-2xl bg-(--crm-dangerbg) p-5">
        <p className="font-bold text-(--crm-ink)">CRM tables are not in the database yet.</p>
        <p className="mt-2 text-sm text-(--crm-dim)">Run <code>database/update-3-crm.sql</code> once in phpMyAdmin (SQL tab), then reload this page. Take a database backup first.</p>
      </div>
    );
  }
  return <CrmShell title="Dashboard" subtitle="Leads, customers, students, team and payments — imhoq.com/crm" saved={sp.saved} err={sp.err ?? (sp.denied ? "Ei section-e tomar access nei. Admin-ke bolo permission dite." : undefined)}>{body}</CrmShell>;
}
