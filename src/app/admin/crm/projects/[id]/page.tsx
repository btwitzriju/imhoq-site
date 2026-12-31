import { notFound } from "next/navigation";
import { requireCrm } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { PROJECT_STATUSES, SERVICES, inr, num, dateStr } from "@/lib/crm";
import { saveProjectCrm, addProjectTask, toggleProjectTask, deleteProjectTask } from "@/lib/crm-actions";
import { CrmShell, Badge, Field, Options, inputCls, smallBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function ProjectDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  const access = await requireCrm('projects');
  const { id } = await params;
  const sp = await searchParams;
  const pid = Number(id);
  const p = (await query<Record<string, unknown>>(
    `SELECT p.*, c.name AS customer, m.name AS assignee FROM crm_projects p
     LEFT JOIN crm_customers c ON c.id = p.customer_id
     LEFT JOIN crm_team_members m ON m.id = p.assigned_to WHERE p.id = ?`, [pid]))[0];
  if (!p) notFound();
  const tasks = await query<{ id: number; title: string; is_done: number; due_on: string | null }>(
    "SELECT id, title, is_done, due_on FROM crm_project_tasks WHERE project_id = ? ORDER BY is_done, id", [pid]);
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const team = await query<{ id: number; name: string }>("SELECT id, name FROM crm_team_members WHERE status = 'active' ORDER BY name");
  const done = tasks.filter((t) => t.is_done).length;
  return (
    <CrmShell title={String(p.name)} saved={sp.saved} err={sp.err}>
      <p className="mt-2 flex flex-wrap items-center gap-2">
        <Badge value={String(p.status)} />
        <span>{p.customer ? String(p.customer) : "No customer"} · {p.service ? String(p.service) : ""} · {inr(num(p.value))} · deadline {dateStr(p.deadline) || "-"} · assigned to {p.assignee ? String(p.assignee) : "Owner"}</span>
      </p>
      {p.notes ? <p className="mt-2 whitespace-pre-line">{String(p.notes)}</p> : null}

      <h2 className="mt-8 text-xl font-extrabold text-(--crm-ink)">Checklist ({done}/{tasks.length})</h2>
      <ul className="mt-3 space-y-2">
        {tasks.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-(--crm-border) bg-(--crm-surface) px-4 py-2">
            <form action={toggleProjectTask}>
              <input type="hidden" name="id" value={t.id} /><input type="hidden" name="project_id" value={pid} />
              <button className={smallBtn}>{t.is_done ? "Undo" : "Done"}</button>
            </form>
            <span className={t.is_done ? "line-through" : "font-semibold text-(--crm-ink)"}>{t.title}</span>
            {t.due_on && <span className="text-xs">due {dateStr(t.due_on)}</span>}
            {access.isAdmin && (<form action={deleteProjectTask} className="ml-auto">
              <input type="hidden" name="id" value={t.id} /><input type="hidden" name="project_id" value={pid} />
              <button className="text-xs underline">Delete</button>
            </form>)}
          </li>
        ))}
      </ul>
      {!tasks.length && <p className="mt-3 text-(--crm-dim)">No checklist items yet. Add the first step above so progress is easy to track.</p>}
      <form action={addProjectTask} className="mt-4 flex flex-wrap gap-2">
        <input type="hidden" name="project_id" value={pid} />
        <input name="title" required placeholder="New checklist item, e.g. Content received" className="w-full max-w-md rounded-xl border border-(--crm-border) bg-(--crm-surface) px-4 py-2.5 text-(--crm-ink)" />
        <input name="due_on" type="date" className="rounded-xl border border-(--crm-border) bg-(--crm-surface) px-3 py-2.5 text-(--crm-ink)" />
        <button className="btn">Add item</button>
      </form>

      <details className="mt-10 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Edit project</summary>
        <form action={saveProjectCrm} className="mt-4 grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={pid} />
          <Field label="Project name *"><input name="name" required defaultValue={String(p.name)} className={inputCls} /></Field>
          <Field label="Customer">
            <select name="customer_id" defaultValue={p.customer_id ? String(p.customer_id) : ""} className={inputCls}>
              <option value="">No customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Service"><select name="service" defaultValue={p.service ? String(p.service) : "Website"} className={inputCls}><Options values={SERVICES} current={p.service ? String(p.service) : undefined} /></select></Field>
          <Field label="Status"><select name="status" defaultValue={String(p.status)} className={inputCls}><Options values={PROJECT_STATUSES} current={String(p.status)} /></select></Field>
          <Field label="Start date"><input name="start_on" type="date" defaultValue={dateStr(p.start_on)} className={inputCls} /></Field>
          <Field label="Deadline"><input name="deadline" type="date" defaultValue={dateStr(p.deadline)} className={inputCls} /></Field>
          <Field label="Project value (₹)"><input name="value" type="number" min="0" step="any" defaultValue={num(p.value)} className={inputCls} /></Field>
          <Field label="Assigned to">
            <select name="assigned_to" defaultValue={p.assigned_to ? String(p.assigned_to) : ""} className={inputCls}>
              <option value="">Me (owner)</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} defaultValue={p.notes ? String(p.notes) : ""} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Save project</button></div>
        </form>
      </details>
    </CrmShell>
  );
}
