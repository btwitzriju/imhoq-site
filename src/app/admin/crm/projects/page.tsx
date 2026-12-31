import Link from "next/link";
import { requireCrm, requireCrmAdmin } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { PROJECT_STATUSES, SERVICES, inr, dateStr } from "@/lib/crm";
import { saveProjectCrm, deleteProjectCrm } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function Projects({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const access = await requireCrm('projects');
  const sp = await searchParams;
  const rows = await query<{ id: number; name: string; service: string | null; status: string; deadline: string | null; value: number; customer: string | null; assignee: string | null; done: number; tasks: number }>(
    `SELECT p.id, p.name, p.service, p.status, p.deadline, p.value, c.name AS customer, m.name AS assignee,
       (SELECT COUNT(*) FROM crm_project_tasks t WHERE t.project_id = p.id AND t.is_done = 1) AS done,
       (SELECT COUNT(*) FROM crm_project_tasks t WHERE t.project_id = p.id) AS tasks
     FROM crm_projects p
     LEFT JOIN crm_customers c ON c.id = p.customer_id
     LEFT JOIN crm_team_members m ON m.id = p.assigned_to
     ORDER BY (p.status = 'completed'), p.deadline IS NULL, p.deadline, p.id DESC LIMIT 300`
  );
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const team = await query<{ id: number; name: string }>("SELECT id, name FROM crm_team_members WHERE status = 'active' ORDER BY name");
  return (
    <CrmShell title="Projects" subtitle="Client work, checklists and deadlines" saved={sp.saved} err={sp.err}>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">New project</summary>
        <form action={saveProjectCrm} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Project name *"><input name="name" required className={inputCls} /></Field>
          <Field label="Customer">
            <select name="customer_id" className={inputCls}>
              <option value="">No customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Service"><select name="service" defaultValue="Website" className={inputCls}><Options values={SERVICES} current="Website" /></select></Field>
          <Field label="Status"><select name="status" defaultValue="not_started" className={inputCls}><Options values={PROJECT_STATUSES} current="not_started" /></select></Field>
          <Field label="Start date"><input name="start_on" type="date" className={inputCls} /></Field>
          <Field label="Deadline"><input name="deadline" type="date" className={inputCls} /></Field>
          <Field label="Project value (₹)"><input name="value" type="number" min="0" step="any" defaultValue="0" className={inputCls} /></Field>
          <Field label="Assigned to">
            <select name="assigned_to" className={inputCls}>
              <option value="">Me (owner)</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Create project</button></div>
        </form>
      </details>
      <Table head={["Project", "Customer", "Status", "Checklist", "Deadline", "Value", "Assigned", ""]}>
        {rows.map((p) => (
          <tr key={p.id} className={tr}>
            <td className={td}><strong className="text-(--crm-ink)">{p.name}</strong>{p.service && <><br /><span className="text-xs">{p.service}</span></>}</td>
            <td className={td}>{p.customer ?? "-"}</td>
            <td className={td}><Badge value={p.status} /></td>
            <td className={td}>{p.done}/{p.tasks}</td>
            <td className={td}>{dateStr(p.deadline) || "-"}</td>
            <td className={td}>{inr(p.value)}</td>
            <td className={td}>{p.assignee ?? "Owner"}</td>
            <td className={td}>
              <div className="flex flex-wrap gap-1">
                <Link href={`/admin/crm/projects/${p.id}`} className={smallBtn}>Open</Link>
                {access.isAdmin && (<form action={deleteProjectCrm}><input type="hidden" name="id" value={p.id} /><ConfirmButton message="Delete this project?" className="text-xs underline">Delete</ConfirmButton></form>)}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="mt-3 text-(--crm-dim)">No projects yet. Open “New project” above and link it to a customer to track the work.</p>}
    </CrmShell>
  );
}
