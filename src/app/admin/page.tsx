import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { reviewPayment, seedStarter } from "@/lib/actions";
import { ConfirmButton } from "@/components/confirm-button";
export const metadata = { title: "Admin | ImHoq" };
export const dynamic = "force-dynamic";

type Lead = { id: number; name: string; email: string | null; phone: string | null; source: string; interest: string | null; message: string | null; status: string; notes: string | null; created_at: string };
type Pay = { id: number; kind: string; item_title: string; amount_inr: number; payer_name: string; payer_phone: string; utr: string; status: string; created_at: string };
const when = (d: string) => new Date(d).toLocaleString("en-IN");

export default async function Admin() {
  await requireAdmin();
  const [pays, courseCount] = await Promise.all([
    query<Pay>("SELECT id, kind, item_title, amount_inr, payer_name, payer_phone, utr, status, created_at FROM payment_submissions ORDER BY (status = 'pending') DESC, id DESC LIMIT 100"),
    query<{ n: number }>("SELECT COUNT(*) AS n FROM courses"),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Admin panel</h1>
        <div className="flex gap-3"><Link href="/admin/settings" className="btn btn-primary">Site settings</Link><Link href="/" className="btn">View site</Link></div>
      </div>
      {courseCount[0].n === 0 && (
        <form action={seedStarter} className="mt-6 rounded-2xl border border-ember p-5">
          <p className="text-ink">No courses are in the database yet. Load the starter courses, services, session tiers and projects.</p>
          <button className="btn btn-primary mt-3">Load starter content</button>
        </form>
      )}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-bold text-ink">Payments ({pays.filter((p) => p.status === "pending").length} waiting)</h2><a href="/admin/export/payments" className="btn !px-4 !py-1.5 text-sm">Download Excel (CSV)</a></div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-line text-ink"><th className="py-2">When</th><th>For</th><th>Amount</th><th>Payer</th><th>Transaction ID</th><th>Status</th><th></th></tr></thead>
        <tbody>{pays.map((p) => (
          <tr key={p.id} className="border-b border-line align-top">
            <td className="py-2">{when(p.created_at)}</td><td>{p.item_title}<br /><span className="text-xs">{p.kind}</span></td><td>₹{p.amount_inr.toLocaleString("en-IN")}</td>
            <td>{p.payer_name}<br />{p.payer_phone}</td><td className="break-all">{p.utr}</td><td>{p.status}</td>
            <td>{p.status === "pending" && (
              <form action={reviewPayment} className="flex gap-2"><input type="hidden" name="id" value={p.id} />
                <button name="decision" value="approve" className="btn !px-3 !py-1 text-xs">Approve</button>
                <button name="decision" value="reject" className="btn !px-3 !py-1 text-xs">Reject</button></form>)}</td>
          </tr>))}
        </tbody></table>{!pays.length && <p className="mt-3">No payments yet.</p>}</div>
      <div className="mt-12 rounded-2xl border border-line p-5">
        <h2 className="font-display text-2xl font-bold text-ink">imhoq CRM</h2>
        <p className="mt-1 text-sm text-ink/70">Leads, customers, invoices, team — sob CRM data CRM-ei thake, ei website admin-e na.</p>
        <Link href="/admin/crm" className="btn btn-primary mt-3">Open CRM (imhoq.com/crm)</Link>
      </div>
    </div>
  );
}
