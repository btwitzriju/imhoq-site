import { query } from "@/lib/db";
import { requireCrm, requireCrmAdmin } from "@/lib/crm-access";
import { FOLLOWUP_TYPES, dateStr, waChat, label } from "@/lib/crm";
import { saveFollowup, doneFollowup, deleteFollowup } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn, waBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

type Row = {
  id: number; type: string; due_on: string; status: string; notes: string | null; result_note: string | null;
  who: string | null; phone: string | null; assignee: string | null; bucket: string;
};

export default async function Followups({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const access = await requireCrm('followups');
  const sp = await searchParams;
  const rows = await query<Row>(
    `SELECT f.id, f.type, f.due_on, f.status, f.notes, f.result_note,
       COALESCE(c.name, l.name) AS who, COALESCE(c.phone, l.phone) AS phone, m.name AS assignee,
       CASE WHEN f.status = 'done' THEN 'done' WHEN f.due_on < CURDATE() THEN 'overdue'
            WHEN f.due_on = CURDATE() THEN 'today' ELSE 'upcoming' END AS bucket
     FROM crm_followups f
     LEFT JOIN leads l ON l.id = f.lead_id
     LEFT JOIN crm_customers c ON c.id = f.customer_id
     LEFT JOIN crm_team_members m ON m.id = f.assigned_to
     ORDER BY f.status = 'done', f.due_on, f.id LIMIT 300`
  );
  // Leads with a next-follow-up date but no follow-up entry yet also show as reminders.
  const leadReminders = await query<{ id: number; name: string; phone: string | null; next_followup_on: string; status: string }>(
    `SELECT id, name, phone, next_followup_on, status FROM leads
     WHERE next_followup_on IS NOT NULL AND status NOT IN ('won','lost')
     ORDER BY next_followup_on LIMIT 100`
  );
  const leads = await query<{ id: number; name: string }>("SELECT id, name FROM leads WHERE status NOT IN ('won','lost') ORDER BY id DESC LIMIT 200");
  const customers = await query<{ id: number; name: string }>("SELECT id, name FROM crm_customers ORDER BY name LIMIT 300");
  const team = await query<{ id: number; name: string }>("SELECT id, name FROM crm_team_members WHERE status = 'active' ORDER BY name");
  const today = new Date().toISOString().slice(0, 10);
  const groups: [string, string][] = [["overdue", "Overdue"], ["today", "Due today"], ["upcoming", "Upcoming"], ["done", "Done"]];

  return (
    <CrmShell title="Follow-ups" subtitle="Calls and messages due today and overdue" saved={sp.saved} err={sp.err}>
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Add a follow-up</summary>
        <form action={saveFollowup} className="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Lead">
            <select name="lead_id" className={inputCls}>
              <option value="">Choose lead</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Or customer">
            <select name="customer_id" className={inputCls}>
              <option value="">Choose customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Type"><select name="type" defaultValue="call" className={inputCls}><Options values={FOLLOWUP_TYPES} current="call" /></select></Field>
          <Field label="Due date *"><input name="due_on" type="date" required defaultValue={today} className={inputCls} /></Field>
          <Field label="Assigned to">
            <select name="assigned_to" className={inputCls}>
              <option value="">Me (owner)</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Notes"><textarea name="notes" rows={2} className={inputCls} /></Field>
          <div className="flex items-end"><button className="btn btn-primary">Add follow-up</button></div>
        </form>
      </details>

      {leadReminders.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">Lead follow-up dates</h2>
          <Table head={["Date", "Lead", "Status", ""]}>
            {leadReminders.map((l) => {
              const wa = waChat(l.phone, `Hello ${l.name}, this is Imdadul Hoque Riju from ImHoq, following up on your enquiry.`);
              return (
                <tr key={l.id} className={tr}>
                  <td className={td}>{dateStr(l.next_followup_on)}{dateStr(l.next_followup_on) < today ? <> <Badge value="overdue" /></> : null}</td>
                  <td className={td}>{l.name}</td>
                  <td className={td}><Badge value={l.status} /></td>
                  <td className={td}>{wa && <a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a>}</td>
                </tr>
              );
            })}
          </Table>
        </>
      )}

      {groups.map(([bucket, title]) => {
        const list = rows.filter((r) => r.bucket === bucket);
        if (!list.length) return null;
        return (
          <div key={bucket}>
            <h2 className="mt-10 text-xl font-extrabold text-(--crm-ink)">{title} ({list.length})</h2>
            <Table head={["Date", "Who", "Type", "Assigned", "Notes", ""]}>
              {list.map((f) => {
                const wa = waChat(f.phone, `Hello ${f.who ?? ""}, this is Imdadul Hoque Riju from ImHoq.`);
                return (
                  <tr key={f.id} className={tr}>
                    <td className={td}>{dateStr(f.due_on)}</td>
                    <td className={td}>{f.who ?? "-"}{f.phone && <><br /><span className="text-xs">{f.phone}</span></>}</td>
                    <td className={td}>{label(f.type)}</td>
                    <td className={td}>{f.assignee ?? "Owner"}</td>
                    <td className={td}>{f.notes ?? ""}{f.result_note && <><br /><span className="text-xs">Result: {f.result_note}</span></>}</td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-1">
                        {wa && f.status === "pending" && <a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a>}
                        {f.status === "pending" && (
                          <form action={doneFollowup} className="flex gap-1">
                            <input type="hidden" name="id" value={f.id} />
                            <input name="result_note" placeholder="Result" aria-label="Result" className="w-28 rounded border border-(--crm-border) px-2 py-1 text-xs" />
                            <button className={smallBtn}>Done</button>
                          </form>
                        )}
                        {access.isAdmin && (<form action={deleteFollowup}><input type="hidden" name="id" value={f.id} /><ConfirmButton message="Delete this follow-up?" className="text-xs underline">Delete</ConfirmButton></form>)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
        );
      })}
      {!rows.length && !leadReminders.length && <p className="mt-6 text-(--crm-dim)">No follow-ups yet. Add one above for a lead or customer, and it will appear here and on the dashboard on its due date.</p>}
    </CrmShell>
  );
}
