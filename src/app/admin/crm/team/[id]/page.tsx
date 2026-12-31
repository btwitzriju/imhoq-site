import Link from "next/link";
import { GeneratePasswordButton } from "@/components/generate-password";
import { requireCrmAdmin, ensureTeamSchema, CRM_PERMISSIONS, DEFAULT_TEAM_PERMISSIONS, parsePermissions } from "@/lib/crm-access";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { TEAM_ROLES, inr, num, dateStr, label } from "@/lib/crm";
import { saveTeamMember, addTeamPayment, deleteTeamPayment, saveTeamLogin, disableTeamLogin } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn, Stat } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function TeamMemberDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string; msg?: string }> }) {
  await requireCrmAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const mid = Number(id);
  const schema = await ensureTeamSchema();
  const m = (await query<Record<string, unknown>>("SELECT * FROM crm_team_members WHERE id = ?", [mid]))[0];
  if (!m) notFound();
  const loginUser = schema.ok && m.user_id
    ? (await query<{ email: string }>("SELECT email FROM users WHERE id = ?", [Number(m.user_id)]))[0]
    : undefined;
  const memberPerms = m.user_id ? parsePermissions(m.permissions as string | null) : DEFAULT_TEAM_PERMISSIONS;
  const [payments, tasks, leads, projects, followups] = await Promise.all([
    query<{ id: number; period_label: string; amount: number; paid_on: string; method: string; notes: string | null }>(
      "SELECT id, period_label, amount, paid_on, method, notes FROM crm_team_payments WHERE member_id = ? ORDER BY paid_on DESC, id DESC", [mid]),
    query<{ id: number; title: string; priority: string; status: string; due_on: string | null }>(
      "SELECT id, title, priority, status, due_on FROM crm_team_tasks WHERE assigned_to = ? ORDER BY status = 'done', due_on IS NULL, due_on", [mid]),
    query<{ id: number; name: string; status: string }>("SELECT id, name, status FROM leads WHERE assigned_to = ? ORDER BY id DESC LIMIT 50", [mid]),
    query<{ id: number; name: string; status: string; deadline: string | null }>(
      "SELECT id, name, status, deadline FROM crm_projects WHERE assigned_to = ? ORDER BY id DESC", [mid]),
    query<{ id: number; type: string; due_on: string; status: string }>(
      "SELECT id, type, due_on, status FROM crm_followups WHERE assigned_to = ? AND status = 'pending' ORDER BY due_on", [mid]),
  ]);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const paidMonth = payments.filter((p) => dateStr(p.paid_on).startsWith(thisMonth)).reduce((s, p) => s + num(p.amount), 0);
  const pending = m.pay_type === "monthly" ? Math.max(0, num(m.pay_amount) - paidMonth) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const s = (k: string) => (m[k] == null ? "" : String(m[k]));

  return (
    <CrmShell title={String(m.name)} saved={sp.saved} err={sp.err} msg={sp.msg}>
      <p className="mt-2">{s("role")} · {s("phone")}{s("email") ? ` · ${s("email")}` : ""}{m.joined_on ? ` · joined ${dateStr(m.joined_on)}` : ""} · {inr(num(m.pay_amount))} {m.pay_type === "monthly" ? "/ month" : "/ project"}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Paid this month" value={inr(paidMonth)} />
        <Stat label="Salary pending" value={m.pay_type === "monthly" ? inr(pending) : "-"} />
        <Stat label="Open tasks" value={String(tasks.filter((t) => t.status !== "done").length)} />
        <Stat label="Assigned leads" value={String(leads.length)} />
      </div>

      <section className="mt-8 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <h2 className="text-lg font-extrabold text-(--crm-ink)">CRM login (alada ID)</h2>
        {!schema.ok ? (
          <p role="alert" className="mt-2 text-sm font-bold text-(--crm-danger)">Login system setup holo na: {schema.error}. Database-e ALTER permission lagbe.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-(--crm-dim)">
              {loginUser
                ? <>Login ache: <strong className="text-(--crm-ink)">{loginUser.email}</strong> · Access: {memberPerms.join(", ") || "kono section na"}{m.status !== "active" ? " · Member inactive, login bondho" : ""}</>
                : "Ekhnno login nei. Email + temporary password diye login banao, tarpor member-ke diye dao. Se imhoq.com/crm/login theke dhuke sudhu tick deoya section gulo dekhbe."}
            </p>
            <form action={saveTeamLogin} className="mt-4 grid gap-4 md:grid-cols-2">
              <input type="hidden" name="member_id" value={mid} />
              <Field label="Login email *"><input name="login_email" type="email" required defaultValue={loginUser?.email ?? s("email")} className={inputCls} /></Field>
              <Field label={loginUser ? "New password (blank = old password thakbe)" : "Temporary password * (min 8)"}>
                <input name="login_password" type="text" autoComplete="off" minLength={loginUser ? undefined : 8} placeholder="Member-ke eta diye dao" className={inputCls} />
                <GeneratePasswordButton />
              </Field>
              <fieldset className="md:col-span-2">
                <legend className="text-xs font-bold uppercase tracking-wide text-(--crm-dim)">Kon kon section dekhte parbe</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CRM_PERMISSIONS.map((perm) => (
                    <label key={perm} className="flex cursor-pointer items-center gap-2 rounded-xl border border-(--crm-border) bg-(--crm-surface2) px-3 py-2 text-sm font-semibold text-(--crm-ink)">
                      <input type="checkbox" name="perm" value={perm} defaultChecked={memberPerms.includes(perm)} className="h-4 w-4 accent-[#0066cc]" />
                      {label(perm)}
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-xs text-(--crm-dim)">Settings, Team/salary, Students, website admin ar delete — egulo kokhonoi team login-e thakbe na.</p>
              </fieldset>
              <div><button className="btn btn-primary">{loginUser ? "Save login & access" : "Create login"}</button></div>
            </form>
            {loginUser && m.status === "active" && (
              <form action={disableTeamLogin} className="mt-3">
                <input type="hidden" name="member_id" value={mid} />
                <ConfirmButton message="Disable this login? Member inactive hoye jabe, CRM-e dhukte parbe na." className="text-sm font-bold text-(--crm-danger) underline">Disable login</ConfirmButton>
              </form>
            )}
          </>
        )}
      </section>

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Salary / payments</h2>
      {payments.length ? (
        <Table head={["Period", "Date", "Amount", "Method", "Notes", ""]}>
          {payments.map((p) => (
            <tr key={p.id} className={tr}>
              <td className={td}>{p.period_label}</td><td className={td}>{dateStr(p.paid_on)}</td>
              <td className={td}>{inr(p.amount)}</td><td className={td}>{label(p.method)}</td><td className={td}>{p.notes ?? ""}</td>
              <td className={td}>
                <form action={deleteTeamPayment}>
                  <input type="hidden" name="id" value={p.id} /><input type="hidden" name="member_id" value={mid} />
                  <ConfirmButton message="Delete this payment entry?" className="text-xs underline">Delete</ConfirmButton>
                </form>
              </td>
            </tr>
          ))}
        </Table>
      ) : <p className="mt-3 text-(--crm-dim)">No salary/payment recorded yet. Add one above when you pay this member.</p>}
      <form action={addTeamPayment} className="mt-4 grid gap-4 md:grid-cols-4">
        <input type="hidden" name="member_id" value={mid} />
        <Field label="Period"><input name="period_label" defaultValue={thisMonth} placeholder="2026-12 or project name" className={inputCls} /></Field>
        <Field label="Amount (₹) *"><input name="amount" type="number" min="0" step="any" required defaultValue={pending || ""} className={inputCls} /></Field>
        <Field label="Date"><input name="paid_on" type="date" defaultValue={today} className={inputCls} /></Field>
        <Field label="Method">
          <select name="method" defaultValue="upi" className={inputCls}>
            <option value="upi">UPI</option><option value="bank">Bank</option><option value="cash">Cash</option><option value="other">Other</option>
          </select>
        </Field>
        <div className="flex items-end"><button className="btn btn-primary">Add payment</button></div>
      </form>

      <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Assigned work</h2>
      {tasks.length > 0 && (
        <Table head={["Task", "Priority", "Status", "Due"]}>
          {tasks.map((t) => (
            <tr key={t.id} className={tr}>
              <td className={td}>{t.title}</td><td className={td}><Badge value={t.priority} /></td>
              <td className={td}><Badge value={t.status} /></td><td className={td}>{dateStr(t.due_on) || "-"}</td>
            </tr>
          ))}
        </Table>
      )}
      {projects.length > 0 && (
        <Table head={["Project", "Status", "Deadline", ""]}>
          {projects.map((p) => (
            <tr key={p.id} className={tr}>
              <td className={td}>{p.name}</td><td className={td}><Badge value={p.status} /></td>
              <td className={td}>{dateStr(p.deadline) || "-"}</td>
              <td className={td}><Link href={`/admin/crm/projects/${p.id}`} className={smallBtn}>Open</Link></td>
            </tr>
          ))}
        </Table>
      )}
      {leads.length > 0 && (
        <Table head={["Lead", "Status"]}>
          {leads.map((l) => (
            <tr key={l.id} className={tr}><td className={td}>{l.name}</td><td className={td}><Badge value={l.status} /></td></tr>
          ))}
        </Table>
      )}
      {followups.length > 0 && (
        <Table head={["Follow-up", "Type", "Status"]}>
          {followups.map((f) => (
            <tr key={f.id} className={tr}><td className={td}>{dateStr(f.due_on)}</td><td className={td}>{label(f.type)}</td><td className={td}><Badge value={f.status} /></td></tr>
          ))}
        </Table>
      )}
      {!tasks.length && !projects.length && !leads.length && !followups.length && <p className="mt-3 text-(--crm-dim)">No work assigned yet. Assign a task above, or assign leads/projects to this member from their pages.</p>}

      <details className="mt-10 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Edit member</summary>
        <form action={saveTeamMember} className="mt-4 grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={mid} />
          <Field label="Name *"><input name="name" required defaultValue={s("name")} className={inputCls} /></Field>
          <Field label="Role"><select name="role" defaultValue={s("role")} className={inputCls}><Options values={TEAM_ROLES} current={s("role")} /></select></Field>
          <Field label="Phone / WhatsApp"><input name="phone" defaultValue={s("phone")} className={inputCls} /></Field>
          <Field label="Email"><input name="email" type="email" defaultValue={s("email")} className={inputCls} /></Field>
          <Field label="Joining date"><input name="joined_on" type="date" defaultValue={dateStr(m.joined_on)} className={inputCls} /></Field>
          <Field label="Pay type">
            <select name="pay_type" defaultValue={s("pay_type")} className={inputCls}>
              <option value="monthly">Monthly salary</option><option value="per_project">Per project</option>
            </select>
          </Field>
          <Field label="Salary / rate (₹)"><input name="pay_amount" type="number" min="0" step="any" defaultValue={num(m.pay_amount)} className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={s("status")} className={inputCls}>
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} defaultValue={s("notes")} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Save member</button></div>
        </form>
      </details>
    </CrmShell>
  );
}
