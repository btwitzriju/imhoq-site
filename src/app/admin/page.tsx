import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { reviewPayment, seedStarter } from "@/lib/actions";
export const metadata = { title: "Admin | imhoq" };
export const dynamic = "force-dynamic";

// Website admin only — no CRM data here. Leads, customers, invoices and team
// live in the CRM (imhoq.com/crm); this page shows website/course numbers.
type Pay = { id: number; kind: string; item_title: string; amount_inr: number; payer_name: string; payer_phone: string; utr: string; status: string; created_at: string };
const when = (d: string) => new Date(d).toLocaleString("en-IN");
const inr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const QUICK: [string, string, string][] = [
  ["Courses", "/admin/courses", "Courses, modules, lessons, class schedule"],
  ["Students", "/admin/students", "Student accounts and enrolments"],
  ["Certificates", "/admin/certificates", "Approve certificate requests"],
  ["Clients", "/admin/clients", "Client logins, projects and files"],
  ["Blog", "/admin/blog", "Add post — title, page address, summary, text"],
  ["Services", "/admin/services", "Service pages on the website"],
  ["Portfolio", "/admin/portfolio", "Portfolio projects"],
  ["Testimonials", "/admin/testimonials", "Client testimonials"],
  ["Book a session", "/admin/sessions", "Session tiers and pricing"],
  ["Page text", "/admin/pages", "About and policy page text"],
  ["Site settings", "/admin/settings", "Contact, payment, home and footer settings"],
];

export default async function Admin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const sp = await searchParams;
  await requireAdmin();
  const one = async (sql: string) => {
    try { return Number((await query<{ v: number }>(sql))[0]?.v ?? 0); } catch { return 0; }
  };
  const [pays, students, activeStudents, courses, coursesLive, clients, certPending, payPending, payPendingAmt, blogLive] =
    await Promise.all([
      query<Pay>("SELECT id, kind, item_title, amount_inr, payer_name, payer_phone, utr, status, created_at FROM payment_submissions ORDER BY (status = 'pending') DESC, id DESC LIMIT 100"),
      one("SELECT COUNT(*) AS v FROM users WHERE role = 'student'"),
      one("SELECT COUNT(DISTINCT user_id) AS v FROM enrollments WHERE status = 'active'"),
      one("SELECT COUNT(*) AS v FROM courses"),
      one("SELECT COUNT(*) AS v FROM courses WHERE is_published = 1"),
      one("SELECT COUNT(*) AS v FROM users WHERE role = 'client'"),
      one("SELECT COUNT(*) AS v FROM certificates WHERE status = 'pending'"),
      one("SELECT COUNT(*) AS v FROM payment_submissions WHERE status = 'pending'"),
      one("SELECT COALESCE(SUM(amount_inr),0) AS v FROM payment_submissions WHERE status = 'pending'"),
      one("SELECT COUNT(*) AS v FROM blog_posts WHERE is_published = 1"),
    ]);
  const stats: [string, string, string, boolean][] = [
    ["Students", String(students), "/admin/students", false],
    ["Active enrolments", String(activeStudents), "/admin/students", false],
    ["Courses live", `${coursesLive} / ${courses}`, "/admin/courses", false],
    ["Payments waiting", `${payPending} · ${inr(payPendingAmt)}`, "#payments", payPending > 0],
    ["Certificates waiting", String(certPending), "/admin/certificates", certPending > 0],
    ["Clients", String(clients), "/admin/clients", false],
    ["Blog posts live", String(blogLive), "/admin/blog", false],
  ];
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Admin panel</h1>
        <div className="flex gap-3"><Link href="/admin/settings" className="btn btn-primary">Site settings</Link><Link href="/" className="btn">View site</Link></div>
      </div>
      {sp.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      <p className="mt-2 text-sm">Website, courses and students — CRM data (leads, customers, invoices, team) CRM-ei thake, ekhane na.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value, href, warn]) => (
          <Link key={label} href={href} className={`block rounded-2xl border p-4 hover:bg-mist/50 ${warn ? "border-[#e11423]" : "border-line bg-white"}`}>
            <div className="text-[11px] font-bold uppercase tracking-wider">{label}</div>
            <div className={`mt-1 text-2xl font-extrabold ${warn ? "text-[#e11423]" : "text-ink"}`}>{value}</div>
          </Link>
        ))}
        <Link href="/admin/crm" className="block rounded-2xl bg-[#0a1f5c] p-4 text-white hover:bg-[#0066cc]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">imhoq CRM</div>
          <div className="mt-1 text-lg font-extrabold">Open CRM →</div>
          <div className="text-xs text-white/70">imhoq.com/crm</div>
        </Link>
      </div>

      {courses === 0 && (
        <form action={seedStarter} className="mt-6 rounded-2xl border border-ember p-5">
          <p className="text-ink">No courses are in the database yet. Load the starter courses, services, session tiers and projects.</p>
          <button className="btn btn-primary mt-3">Load starter content</button>
        </form>
      )}

      <h2 className="mt-10 font-display text-2xl font-bold text-ink">Quick links</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK.map(([label, href, desc]) => (
          <Link key={href} href={href} className="block rounded-2xl border border-line bg-white p-4 hover:bg-mist/50">
            <b className="text-ink">{label}</b>
            <span className="mt-0.5 block text-sm">{desc}</span>
          </Link>
        ))}
      </div>

      <div id="payments" className="mt-10 flex flex-wrap items-center justify-between gap-3 scroll-mt-24"><h2 className="font-display text-2xl font-bold text-ink">Payments ({payPending} waiting{payPending ? ` · ${inr(payPendingAmt)}` : ""})</h2><a href="/admin/export/payments" className="btn !px-4 !py-1.5 text-sm">Download Excel (CSV)</a></div>
      <p className="mt-1 text-sm">Course/session payments students submitted on the website. Approve korle course access khule jabe.</p>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-line text-ink"><th className="py-2">When</th><th>For</th><th>Amount</th><th>Payer</th><th>Transaction ID</th><th>Status</th><th></th></tr></thead>
        <tbody>{pays.map((p) => (
          <tr key={p.id} className="border-b border-line align-top">
            <td className="py-2">{when(p.created_at)}</td><td>{p.item_title}<br /><span className="text-xs">{p.kind}</span></td><td>{inr(p.amount_inr)}</td>
            <td>{p.payer_name}<br />{p.payer_phone}</td><td className="break-all">{p.utr}</td><td>{p.status}</td>
            <td>{p.status === "pending" && (
              <form action={reviewPayment} className="flex gap-2"><input type="hidden" name="id" value={p.id} />
                <button name="decision" value="approve" className="btn !px-3 !py-1 text-xs">Approve</button>
                <button name="decision" value="reject" className="btn !px-3 !py-1 text-xs">Reject</button></form>)}</td>
          </tr>))}
        </tbody></table>{!pays.length && <p className="mt-3">No website payments yet. Students pay from a course page and submit the transaction ID — sethane thekei ekhane asbe.</p>}</div>

      <div className="mt-12 rounded-2xl border border-line p-5">
        <h2 className="font-display text-2xl font-bold text-ink">imhoq CRM</h2>
        <p className="mt-1 text-sm text-ink/70">Leads, customers, invoices, team — sob CRM data CRM-ei thake, ei website admin-e na.</p>
        <Link href="/admin/crm" className="btn btn-primary mt-3">Open CRM (imhoq.com/crm)</Link>
      </div>
    </div>
  );
}
