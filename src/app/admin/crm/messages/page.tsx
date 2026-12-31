import Link from "next/link";
import { query, run } from "@/lib/db";
import { requireCrm, ensureMessageSchema } from "@/lib/crm-access";
import { num } from "@/lib/crm";
import { sendCrmMessage, sendNotice, deleteNotice, markNoticeRead } from "@/lib/crm-actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CrmShell, Avatar, Empty, Field, inputCls, smallBtn } from "@/components/crm-ui";
export const metadata = { title: "Messages | CRM | imhoq" };
export const dynamic = "force-dynamic";

type Msg = { id: number; sender: "admin" | "member"; body: string; created_at: string };
type Notice = { id: number; title: string; body: string; created_at: string; read_count?: number; is_read?: number };
type MemberRow = { id: number; name: string; role: string; status: string; unread: number; last_body: string | null; last_at: string | null };

const when = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

function Thread({ messages, mine, memberName }: { messages: Msg[]; mine: "admin" | "member"; memberName: string }) {
  if (!messages.length)
    return <Empty>Ekhnno kono message nei. Niche likhe pathao.</Empty>;
  return (
    <div className="grid gap-2.5">
      {messages.map((m) => {
        const own = m.sender === mine;
        return (
          <div key={m.id} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${own ? "justify-self-end bg-(--crm-accent) text-white" : "justify-self-start bg-(--crm-surface2) text-(--crm-ink)"}`}>
            <div className={`text-[11px] font-bold ${own ? "text-white/70" : "text-(--crm-dim)"}`}>
              {m.sender === "admin" ? "Admin" : memberName} · {when(m.created_at)}
            </div>
            <div className="whitespace-pre-line text-sm">{m.body}</div>
          </div>
        );
      })}
    </div>
  );
}

function SendBox({ memberId }: { memberId?: number }) {
  return (
    <form action={sendCrmMessage} className="mt-4 flex items-end gap-2">
      {memberId ? <input type="hidden" name="member_id" value={memberId} /> : null}
      <textarea name="body" required maxLength={3000} rows={2} placeholder="Message likho..." className={`${inputCls} flex-1`} />
      <button className="btn btn-primary shrink-0">Send</button>
    </form>
  );
}

export default async function Messages({ searchParams }: { searchParams: Promise<{ member?: string; saved?: string; err?: string; msg?: string }> }) {
  const sp = await searchParams;
  const access = await requireCrm();
  const schema = await ensureMessageSchema();

  let members: MemberRow[] = [];
  let selected: MemberRow | null = null;
  let thread: Msg[] = [];
  let notices: Notice[] = [];
  let memberTotal = 0;

  if (schema.ok) {
    try {
      if (access.isAdmin) {
        members = await query<MemberRow>(
          `SELECT m.id, m.name, m.role, m.status,
             (SELECT COUNT(*) FROM crm_messages x WHERE x.member_id = m.id AND x.sender = 'member' AND x.read_by_admin_at IS NULL) AS unread,
             (SELECT body FROM crm_messages x WHERE x.member_id = m.id ORDER BY x.id DESC LIMIT 1) AS last_body,
             (SELECT created_at FROM crm_messages x WHERE x.member_id = m.id ORDER BY x.id DESC LIMIT 1) AS last_at
           FROM crm_team_members m ORDER BY unread DESC, m.status = 'active' DESC, m.name`);
        const wanted = Number(sp.member) || 0;
        selected = members.find((m) => m.id === wanted) ?? null;
        memberTotal = members.filter((m) => m.status === "active").length;
        notices = await query<Notice>(
          `SELECT n.id, n.title, n.body, n.created_at,
             (SELECT COUNT(*) FROM crm_notice_reads r WHERE r.notice_id = n.id) AS read_count
           FROM crm_notices n ORDER BY n.id DESC LIMIT 50`);
      } else if (access.memberId) {
        notices = await query<Notice>(
          `SELECT n.id, n.title, n.body, n.created_at,
             EXISTS(SELECT 1 FROM crm_notice_reads r WHERE r.notice_id = n.id AND r.member_id = ?) AS is_read
           FROM crm_notices n ORDER BY n.id DESC LIMIT 50`, [access.memberId]);
      }
      const threadMemberId = access.isAdmin ? selected?.id : access.memberId;
      if (threadMemberId) {
        thread = await query<Msg>(
          "SELECT id, sender, body, created_at FROM crm_messages WHERE member_id = ? ORDER BY id DESC LIMIT 200",
          [threadMemberId]);
        thread.reverse();
        // Opening the thread marks the other side's messages read.
        if (access.isAdmin)
          await run("UPDATE crm_messages SET read_by_admin_at = NOW() WHERE member_id = ? AND sender = 'member' AND read_by_admin_at IS NULL", [threadMemberId]);
        else
          await run("UPDATE crm_messages SET read_by_member_at = NOW() WHERE member_id = ? AND sender = 'admin' AND read_by_member_at IS NULL", [threadMemberId]);
      }
    } catch {
      // Tables vanished mid-flight: show the setup banner instead of crashing.
      members = []; thread = []; notices = [];
    }
  }

  const noticeList = (
    <section className="crm-card mt-4">
      <h2 className="text-lg font-extrabold text-(--crm-ink)">Notices</h2>
      <p className="mt-0.5 text-xs text-(--crm-dim)">Admin notice dile sob team member ekhane dekhte parbe.</p>
      {access.isAdmin && (
        <form action={sendNotice} className="mt-3 grid gap-3">
          <Field label="Notice title *"><input name="title" required maxLength={160} placeholder="Jemon: Kal sokal 10 tay meeting" className={inputCls} /></Field>
          <Field label="Notice *"><textarea name="body" required maxLength={5000} rows={3} placeholder="Sob team member-ke ja janate chao likho..." className={inputCls} /></Field>
          <div><button className="btn btn-primary">Send notice to all team</button></div>
        </form>
      )}
      <div className="mt-4 grid gap-3">
        {notices.map((n) => {
          const unread = !access.isAdmin && !num(n.is_read);
          return (
            <article key={n.id} className={`rounded-2xl border p-4 ${unread ? "border-(--crm-accent) bg-(--crm-soft)" : "border-(--crm-border) bg-(--crm-surface2)"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-extrabold text-(--crm-ink)">{n.title}{unread && <span className="ml-2 rounded-full bg-[#e11423] px-2 py-0.5 text-[11px] font-extrabold text-white">New</span>}</h3>
                <span className="text-xs text-(--crm-dim)">{when(n.created_at)}</span>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-(--crm-ink)">{n.body}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {access.isAdmin && <span className="text-xs font-semibold text-(--crm-dim)">Read by {num(n.read_count)}/{memberTotal} members</span>}
                {unread && (
                  <form action={markNoticeRead}>
                    <input type="hidden" name="notice_id" value={n.id} />
                    <button className={smallBtn}>Mark as read</button>
                  </form>
                )}
                {access.isAdmin && (
                  <form action={deleteNotice}>
                    <input type="hidden" name="id" value={n.id} />
                    <ConfirmButton message="Delete this notice for everyone?" className="text-xs font-semibold text-(--crm-danger) underline">Delete</ConfirmButton>
                  </form>
                )}
              </div>
            </article>
          );
        })}
        {!notices.length && <Empty>Ekhnno kono notice nei.{access.isAdmin ? " Upor theke notice pathale sob team member ekhane pabe." : " Admin notice pathale ekhane dekhabe."}</Empty>}
      </div>
    </section>
  );

  return (
    <CrmShell title="Messages" subtitle={access.isAdmin ? "Team member-der sathe message, ar sobar jonno notice" : "Admin-ke message koro, notice ekhane pabe"} saved={sp.saved} err={sp.err} msg={sp.msg}>
      {!schema.ok && (
        <p role="alert" className="mt-4 rounded-xl bg-(--crm-dangerbg) px-4 py-2.5 text-sm font-bold text-(--crm-danger)">
          Message system setup hoyni: {schema.error ?? "database update failed"}. Database-e CREATE TABLE permission lagbe.
        </p>
      )}

      {access.isAdmin ? (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
            <section className="crm-card">
              <h2 className="text-lg font-extrabold text-(--crm-ink)">Team members</h2>
              <div className="mt-3 grid gap-1.5">
                {members.map((m) => (
                  <Link key={m.id} href={`/admin/crm/messages?member=${m.id}`}
                    className={`flex items-center gap-3 rounded-2xl p-3 ${selected?.id === m.id ? "bg-(--crm-soft)" : "bg-(--crm-surface2) hover:bg-(--crm-soft)"}`}>
                    <Avatar name={m.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-bold text-(--crm-ink)">
                        <span className="truncate">{m.name}</span>
                        {num(m.unread) > 0 && <span className="rounded-full bg-[#e11423] px-2 py-0.5 text-[11px] font-extrabold text-white">{num(m.unread)} new</span>}
                      </span>
                      <span className="block truncate text-xs text-(--crm-dim)">
                        {m.last_body ?? `${m.role}${m.status !== "active" ? " · inactive" : ""}`}
                      </span>
                    </span>
                  </Link>
                ))}
                {!members.length && <Empty>Team member nei ekhono. Team page theke member add koro.</Empty>}
              </div>
            </section>

            <section className="crm-card">
              {selected ? (
                <>
                  <h2 className="text-lg font-extrabold text-(--crm-ink)">{selected.name}</h2>
                  <p className="mb-3 text-xs text-(--crm-dim)">{selected.role}{selected.status !== "active" ? " · inactive" : ""}</p>
                  <Thread messages={thread} mine="admin" memberName={selected.name} />
                  <SendBox memberId={selected.id} />
                </>
              ) : (
                <Empty>Ba dik theke ekjon team member select koro, tar sathe message hobe ekhane.</Empty>
              )}
            </section>
          </div>
          {noticeList}
        </>
      ) : (
        <>
          <section className="crm-card mt-4">
            <h2 className="text-lg font-extrabold text-(--crm-ink)">Admin</h2>
            <p className="mb-3 text-xs text-(--crm-dim)">Kichu janar thakle admin-ke ekhane message koro.</p>
            <Thread messages={thread} mine="member" memberName={access.user.full_name} />
            <SendBox />
          </section>
          {noticeList}
        </>
      )}
    </CrmShell>
  );
}
