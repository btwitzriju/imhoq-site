import Link from "next/link";
import { requireCrmAdmin, ensureTeamSchema, parsePermissions } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { TEAM_ROLES, inr, num, dateStr, label } from "@/lib/crm";
import { saveTeamMember, deleteTeamMember, saveTeamTask, deleteTeamTask, setTeamTaskStatus } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn, Stat } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Team({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string; msg?: string }> }) {
  await requireCrmAdmin();
  const sp = await searchParams;
  const schema = await ensureTeamSchema();
  const members = await query<{ id: number; name: string; role: string; phone: string | null; pay_type: string; pay_amount: number; status: string; open_tasks: number; paid_month: number; login_email: string | null; permissions: string | null }>(
    `SELECT m.id, m.name, m.role, m.phone, m.pay_type, m.pay_amount, m.status,
       ${schema.ok ? "(SELECT email FROM users WHERE id = m.user_id) AS login_email, m.permissions," : "NULL AS login_email, NULL AS permissions,"}
       (SELECT COUNT(*) FROM crm_team_tasks t WHERE t.assigned_to = m.id AND t.status IN ('todo','in_progress','blocked')) AS open_tasks,
       COALESCE((SELECT SUM(amount) FROM crm_team_payments p WHERE p.member_id = m.id AND YEAR(p.paid_on) = YEAR(CURDATE()) AND MONTH(p.paid_on) = MONTH(CURDATE())),0) AS paid_month
     FROM crm_team_members m ORDER BY m.status = 'inactive', m.name`
  );
  const tasks = await query<{ id: number; title: string; priority: string; status: string; due_on: string | null; assignee: string | null; customer: string | null; project: string | null }>(
    `SELECT t.id, t.title, t.priority, t.status, t.due_on, m.name AS assignee, c.name AS customer, p.name AS project
     FROM crm_team_tasks t
     LEFT JOIN crm_team_members m ON m.id = t.assigned_to
     LEFT JOIN crm_customers c ON c.id = t.customer_id
     LEFT JOIN crm_projects p ON p.id = t.project_id
     ORDER BY t.status = 'done', t.due_on IS NULL, t.due_on, t.id DESC LIMIT 300`
  );
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const projects = await query<{ id: number; name: string }>("SELECT id, name FROM crm_projects ORDER BY id DESC LIMIT 200");
  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status !== "done");
  return (
    <CrmShell title="Team" subtitle="People who work with you — tasks, salary and logins" saved={sp.saved} err={sp.err} msg={sp.msg}>
      <p className="mt-2">Prottek member-ke alada login ID dite paro — Open kore "CRM login" section theke. Tara sudhu tick deoya section gulo-i dekhbe; Settings, Team/salary ar taka-r total hisab tader kache thakbe na.</p>
      {!schema.ok && <p role="alert" className="mt-3 rounded-xl bg-(--crm-dangerbg) px-4 py-2.5 text-sm font-bold text-(--crm-danger)">Login system setup holo na: {schema.error}. Database user-er ALTER permission na thakle phpMyAdmin-e users role enum-e &apos;team&apos; ar crm_team_members-e user_id/permissions column add korte hobe.</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Team members" value={String(members.filter((m) => m.status === "active").length)} />
        <Stat label="Open tasks" value={String(open.length)} />
        <Stat label="Overdue tasks" value={String(open.filter((t) => t.due_on && dateStr(t.due_on) < today).length)} />
      </div>

      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Add a team member</summary>
        <form action={saveTeamMember} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Name *"><input name="name" required className={inputCls} /></Field>
          <Field label="Role"><select name="role" defaultValue="Developer" className={inputCls}><Options values={TEAM_ROLES} current="Developer" /></select></Field>
          <Field label="Phone / WhatsApp"><input name="phone" className={inputCls} /></Field>
          <Field label="Email"><input name="email" type="email" className={inputCls} /></Field>
          <Field label="Joining date"><input name="joined_on" type="date" className={inputCls} /></Field>
          <Field label="Pay type">
            <select name="pay_type" defaultValue="monthly" className={inputCls}>
              <option value="monthly">Monthly salary</option><option value="per_project">Per project</option>
            </select>
          </Field>
          <Field label="Salary / rate (₹)"><input name="pay_amount" type="number" min="0" step="any" defaultValue="0" className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" defaultValue="active" className={inputCls}>
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Add member</button></div>
        </form>
      </details>

      <Table head={["Member", "Role", "Pay", "Paid this month", "Pending", "Open tasks", ""]}>
        {members.map((m) => {
          const pending = m.pay_type === "monthly" ? Math.max(0, num(m.pay_amount) - num(m.paid_month)) : 0;
          return (
            <tr key={m.id} className={tr}>
              <td className={td}><strong className="text-(--crm-ink)">{m.name}</strong>{m.phone && <><br /><span className="text-xs">{m.phone}</span></>}{m.status === "inactive" && <><br /><Badge value="inactive" /></>}
                <br /><span className="text-xs">{m.login_email ? `Login: ${m.login_email} · ${parsePermissions(m.permissions).join(", ") || "no section"}` : "Login nei — Open kore banao"}</span></td>
              <td className={td}>{m.role}</td>
              <td className={td}>{inr(m.pay_amount)} {m.pay_type === "monthly" ? "/ month" : "/ project"}</td>
              <td className={td}>{inr(m.paid_month)}</td>
              <td className={td}>{m.pay_type === "monthly" ? inr(pending) : "-"}</td>
              <td className={td}>{m.open_tasks}</td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  <Link href={`/admin/crm/team/${m.id}`} className={smallBtn}>Open</Link>
                  <form action={deleteTeamMember}><input type="hidden" name="id" value={m.id} /><ConfirmButton message="Delete this team member?" className="text-xs underline">Delete</ConfirmButton></form>
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
      {!members.length && <p className="mt-3 text-(--crm-dim)">No team members yet. Add members above to assign leads, projects and tasks to them.</p>}

      <h2 className="mt-12 text-xl font-extrabold text-(--crm-ink)">Team tasks</h2>
      <details className="mt-4 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Add a task</summary>
        <form action={saveTeamTask} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Task *"><input name="title" required className={inputCls} /></Field>
          <Field label="Assigned to">
            <select name="assigned_to" className={inputCls}>
              <option value="">Me (owner)</option>
              {members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select name="priority" defaultValue="normal" className={inputCls}>
              <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
            </select>
          </Field>
          <Field label="Status">
            <select name="status" defaultValue="todo" className={inputCls}>
              <option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option><option value="blocked">Blocked</option>
            </select>
          </Field>
          <Field label="Due date"><input name="due_on" type="date" className={inputCls} /></Field>
          <Field label="Customer">
            <select name="customer_id" className={inputCls}>
              <option value="">No customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Project">
            <select name="project_id" className={inputCls}>
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Add task</button></div>
        </form>
      </details>
      <Table head={["Task", "Assigned", "For", "Priority", "Status", "Due", ""]}>
        {tasks.map((t) => (
          <tr key={t.id} className={tr}>
            <td className={td}><strong className="text-(--crm-ink)">{t.title}</strong></td>
            <td className={td}>{t.assignee ?? "Owner"}</td>
            <td className={td}>{[t.customer, t.project].filter(Boolean).join(" · ") || "-"}</td>
            <td className={td}><Badge value={t.priority} /></td>
            <td className={td}>
              <form action={setTeamTaskStatus} className="flex gap-1">
                <input type="hidden" name="id" value={t.id} />
                <select name="status" defaultValue={t.status} aria-label="Task status" className="rounded border border-(--crm-border) px-2 py-1 text-xs">
                  {["todo", "in_progress", "done", "blocked"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
                <button className={smallBtn}>Save</button>
              </form>
            </td>
            <td className={td}>{dateStr(t.due_on) || "-"}{t.status !== "done" && t.due_on && dateStr(t.due_on) < today ? <> <Badge value="overdue" /></> : null}</td>
            <td className={td}>
              <form action={deleteTeamTask}><input type="hidden" name="id" value={t.id} /><ConfirmButton message="Delete this task?" className="text-xs underline">Delete</ConfirmButton></form>
            </td>
          </tr>
        ))}
      </Table>
      {!tasks.length && <p className="mt-3 text-(--crm-dim)">No tasks yet. Add a task above and assign it to a team member.</p>}
    </CrmShell>
  );
}
