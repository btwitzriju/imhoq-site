import Link from "next/link";
import { requireCrm } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { LEAD_STATUSES, LEAD_SOURCES, SERVICES, inr, dateStr, waChat } from "@/lib/crm";
import { saveLead, deleteLeadCrm, convertLead, importLeadsCsv, updateLeadStatus } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Badge, Field, Options, Table, td, tr, inputCls, smallBtn, waBtn } from "@/components/crm-ui";
export const dynamic = "force-dynamic";
const STATUS_LABELS: Record<string, string> = {
  new: "New", contacted: "Contacted", interested: "Interested",
  meeting: "Meeting", proposal_sent: "Proposal Sent",
  negotiation: "Negotiation", won: "Won (Client)", lost: "Lost",
};


type Lead = {
  id: number; name: string; email: string | null; phone: string | null; source: string; interest: string | null;
  message: string | null; status: string; notes: string | null; business_name: string | null; budget: number | null;
  score: string; lost_reason: string | null; next_followup_on: string | null; assigned_to: number | null;
  customer_id: number | null; created_at: string; assignee: string | null;
};

export default async function Leads({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; edit?: string; new?: string; saved?: string; err?: string; msg?: string; updated?: string }> }) {
  const access = await requireCrm('leads');
  const sp = await searchParams;
  const status = sp.status ?? "";
  const q = (sp.q ?? "").trim().slice(0, 60);
  const like = `%${q}%`;
  const leads = await query<Lead>(
    `SELECT l.*, m.name AS assignee FROM leads l LEFT JOIN crm_team_members m ON m.id = l.assigned_to
     WHERE (? = '' OR l.status = ?) AND (? = '' OR l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.business_name LIKE ?)
     ORDER BY l.id DESC LIMIT 300`,
    [status, status, q, like, like, like, like]
  );
  const team = await query<{ id: number; name: string }>("SELECT id, name FROM crm_team_members WHERE status = 'active' ORDER BY name");
  const editing = sp.edit ? leads.find((l) => l.id === Number(sp.edit)) : undefined;
  // Duplicate phone warning for the lead being edited / recently added numbers.
  const dupes = await query<{ phone: string; n: number }>(
    "SELECT phone, COUNT(*) AS n FROM leads WHERE phone IS NOT NULL AND phone <> '' GROUP BY phone HAVING n > 1"
  );
  const dupePhones = new Set(dupes.map((d) => d.phone));

  return (
    <CrmShell title="Leads" subtitle="Website enquiries and new business leads" saved={sp.saved} err={sp.err}>
      <p className="mt-2">Website enquiry and popup leads land here automatically.{access.isAdmin && <> Students stay in <Link href="/admin/students" className="underline">Students</Link>;</>} won leads become Customers.</p>
      {sp.msg && (
        <p role="status" className="no-print mt-4 rounded-xl bg-(--crm-soft) px-4 py-2.5 text-sm font-bold text-(--crm-accent)">{sp.msg.slice(0, 300)}</p>
      )}
      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5">
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">Import leads from CSV</summary>
        <p className="mt-2 text-sm text-(--crm-dim)">
          Google Business lead list CSV upload koro (Business Name ar Phone column thakte hobe). Duplicate phone skip hobe.
          Prottek imported lead-er WhatsApp follow-up auto set hobe — kal theke protidin 30 jon kore.
        </p>
        <form action={importLeadsCsv} className="mt-4 flex flex-wrap items-end gap-3">
          <Field label="CSV file">
            <input name="csv" type="file" accept=".csv,text/csv" required className={inputCls} />
          </Field>
          <button className="btn btn-primary">Import leads</button>
        </form>
      </details>
      <form className="mt-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, phone, email, business" className="w-full max-w-sm rounded-xl border border-(--crm-border) bg-(--crm-surface) px-4 py-2.5 text-(--crm-ink)" />
        <select name="status" defaultValue={status} className="rounded-xl border border-(--crm-border) bg-(--crm-surface) px-3 py-2.5 text-(--crm-ink)">
          <option value="">All statuses</option>
          <Options values={LEAD_STATUSES} current={status} />
        </select>
        <button className="btn">Search</button>
      </form>

      <details className="mt-6 rounded-2xl border border-(--crm-border) bg-(--crm-surface) p-5" open={Boolean(editing || sp.new)}>
        <summary className="cursor-pointer text-lg font-extrabold text-(--crm-ink)">{editing ? `Edit lead: ${editing.name}` : "Add a lead"}</summary>
        <form action={saveLead} className="mt-4 grid gap-4 md:grid-cols-3">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <Field label="Name *"><input name="name" required defaultValue={editing?.name ?? ""} className={inputCls} /></Field>
          <Field label="Business name"><input name="business_name" defaultValue={editing?.business_name ?? ""} className={inputCls} /></Field>
          <Field label="Phone / WhatsApp"><input name="phone" defaultValue={editing?.phone ?? ""} className={inputCls} /></Field>
          <Field label="Email"><input name="email" type="email" defaultValue={editing?.email ?? ""} className={inputCls} /></Field>
          <Field label="Source"><select name="source" defaultValue={editing?.source ?? "facebook"} className={inputCls}><Options values={LEAD_SOURCES} current={editing?.source} /></select></Field>
          <Field label="Service interest"><select name="interest" defaultValue={editing?.interest ?? "Website"} className={inputCls}><Options values={SERVICES} current={editing?.interest} /></select></Field>
          <Field label="Budget (₹)"><input name="budget" type="number" min="0" step="any" defaultValue={editing?.budget ?? ""} className={inputCls} /></Field>
          <Field label="Status"><select name="status" defaultValue={editing?.status ?? "new"} className={inputCls}><Options values={LEAD_STATUSES} current={editing?.status} /></select></Field>
          <Field label="Score"><select name="score" defaultValue={editing?.score ?? "warm"} className={inputCls}><Options values={["hot", "warm", "cold"]} current={editing?.score} /></select></Field>
          <Field label="Next follow-up"><input name="next_followup_on" type="date" defaultValue={dateStr(editing?.next_followup_on)} className={inputCls} /></Field>
          <Field label="Assigned to">
            <select name="assigned_to" defaultValue={editing?.assigned_to ?? ""} className={inputCls}>
              <option value="">Me (owner)</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Lost reason (if lost)"><input name="lost_reason" defaultValue={editing?.lost_reason ?? ""} className={inputCls} /></Field>
          <Field label="Message"><textarea name="message" rows={2} defaultValue={editing?.message ?? ""} className={inputCls} /></Field>
          <Field label="Notes"><textarea name="notes" rows={2} defaultValue={editing?.notes ?? ""} className={inputCls} /></Field>
          <div className="flex items-end gap-2">
            <button className="btn btn-primary">{editing ? "Save lead" : "Add lead"}</button>
            {editing && <Link href="/admin/crm/leads" className="btn">Cancel</Link>}
          </div>
        </form>
      </details>

      <Table head={["Lead", "Contact", "Service / budget", "Status / Reply", "Follow-up", "Assigned", ""]}>
        {leads.map((l) => {
          const wa = waChat(l.phone, `Hello ${l.name}, this is Imdadul Hoque Riju from imhoq. Thank you for your enquiry${l.interest ? ` about ${l.interest}` : ""}. When is a good time to talk?`);
          return (
            <tr key={l.id} id={`lead-${l.id}`} className={`${tr} scroll-mt-24 ${sp.updated === String(l.id) ? "outline-2 outline-(--crm-accent) [&>td]:bg-(--crm-soft)" : ""}`}>
              <td className={td}>
                <strong className="text-base text-(--crm-ink)">{l.name}</strong>
                {sp.updated === String(l.id) && <span className="ml-2 rounded-full bg-(--crm-accent) px-2 py-0.5 text-[11px] font-bold text-white">Updated</span>}
                {l.phone && <><br /><a href={`tel:${l.phone}`} className="font-bold text-(--crm-accent) underline">{l.phone}</a></>}
                <br /><span className="text-xs">{l.source} · {dateStr(l.created_at)}</span>
                {l.phone && dupePhones.has(l.phone) && <><br /><span className="text-xs font-semibold text-(--crm-warn)">Duplicate phone number</span></>}
                {l.message && <><br /><span className="text-xs">{l.message}</span></>}
                {l.notes && l.notes.split("\n").filter(Boolean).map((line, i) => /^\[\d{4}-\d{2}-\d{2}\]/.test(line)
                  ? <span key={i} className="mt-1.5 block rounded-lg bg-amber-100 px-2.5 py-1.5 text-sm font-bold text-amber-900 ring-1 ring-amber-300">{line}</span>
                  : <span key={i} className="mt-1 block text-xs text-(--crm-dim)">{line}</span>)}
              </td>
              <td className={td}>
                {l.phone && <a href={`tel:${l.phone}`} className="underline">{l.phone}</a>}
                {l.email && <><br />{l.email}</>}
                {wa && <><br /><a href={wa} target="_blank" rel="noreferrer" className={waBtn}>WhatsApp</a></>}
              </td>
              <td className={td}>{l.interest ?? "-"}{l.budget ? <><br />{inr(l.budget)}</> : null}<br /><Badge value={l.score} /></td>
              <td className={td}>
                <form action={updateLeadStatus} className="grid min-w-44 gap-1.5">
                  <input type="hidden" name="id" value={l.id} /><input type="hidden" name="return_q" value={q} /><input type="hidden" name="return_status" value={status} />
                  <select name="status" defaultValue={l.status} aria-label="Lead status" className="w-full rounded-lg border border-(--crm-border) bg-(--crm-surface) px-2 py-1.5 text-sm font-semibold text-(--crm-ink)">
                    {LEAD_STATUSES.map((st) => <option key={st} value={st}>{STATUS_LABELS[st] ?? st}</option>)}
                  </select>
                  <input name="said" placeholder="What did they say..." aria-label="What did they say" className="w-full rounded-lg border border-(--crm-border) bg-(--crm-surface) px-2 py-1.5 text-sm text-(--crm-ink)" />
                  <button className="btn btn-primary !px-3 !py-1.5 text-xs">Save status</button>
                </form>
                {l.lost_reason && <span className="text-xs">{l.lost_reason}</span>}
              </td>
              <td className={td}>{dateStr(l.next_followup_on) || "-"}</td>
              <td className={td}>{l.assignee ?? "Owner"}</td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  <Link href={`/admin/crm/leads?edit=${l.id}`} className={smallBtn}>Edit</Link>
                  {l.customer_id
                    ? <Link href={`/admin/crm/customers/${l.customer_id}`} className={smallBtn}>Customer</Link>
                    : <form action={convertLead}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="return_q" value={q} /><input type="hidden" name="return_status" value={status} /><button className={smallBtn}>Make customer</button></form>}
                  {access.isAdmin && (<form action={deleteLeadCrm}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="return_q" value={q} /><input type="hidden" name="return_status" value={status} /><ConfirmButton message="Delete this lead?" className="text-xs underline">Delete</ConfirmButton></form>)}
                </div>
              </td>
            </tr>
          );
        })}
      </Table>
      {!leads.length && <p className="mt-3 text-(--crm-dim)">No leads found{q || status ? " for this search/filter — clear it to see all leads" : ""}. New website enquiries appear here automatically, or add a lead with the form above.</p>}
    </CrmShell>
  );
}
