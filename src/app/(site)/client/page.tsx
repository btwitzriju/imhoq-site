import Link from "next/link";
import { PageHead, wrap } from "@/components/ui";
import { requireClient } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { query } from "@/lib/db";
import { getSettings, wa } from "@/lib/settings";
import { fmtDate } from "@/lib/learn";
export const metadata = { title: "Client area | imhoq", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const leadLabel: Record<string, string> = { new: "Received", contacted: "We have contacted you", converted: "Work started", closed: "Closed" };
const projLabel: Record<string, string> = { planning: "Planning", in_progress: "In progress", review: "In review", completed: "Completed", on_hold: "On hold" };
const fileLabel: Record<string, string> = { invoice: "Invoice", quote: "Quote", file: "File" };
const payLabel: Record<string, string> = { pending: "Waiting for confirmation", verified: "Confirmed", rejected: "Could not be confirmed" };

export default async function Client() {
  const user = await requireClient(); // student -> student account, admin/team -> CRM
  const s = await getSettings();
  const [projects, updates, files, leads, pays] = await Promise.all([
    query<{ id: number; title: string; description: string | null; status: string; progress: number; due_on: Date | null }>("SELECT id, title, description, status, progress, due_on FROM client_projects WHERE user_id = ? ORDER BY id DESC", [user.id]).catch(() => []),
    query<{ id: number; project_id: number; message: string; created_at: Date }>("SELECT x.id, x.project_id, x.message, x.created_at FROM project_updates x JOIN client_projects p ON p.id = x.project_id WHERE p.user_id = ? ORDER BY x.id DESC LIMIT 100", [user.id]).catch(() => []),
    query<{ id: number; project_id: number | null; title: string; file_url: string; kind: string; created_at: Date }>("SELECT id, project_id, title, file_url, kind, created_at FROM client_files WHERE user_id = ? ORDER BY id DESC LIMIT 100", [user.id]).catch(() => []),
    query<{ id: number; source: string; interest: string | null; message: string | null; status: string; created_at: Date }>("SELECT id, source, interest, message, status, created_at FROM leads WHERE email = ? OR phone = ? ORDER BY id DESC LIMIT 20", [user.email, user.phone ?? "-"]).catch(() => []),
    query<{ id: number; item_title: string; kind: string; amount_inr: number; status: string; created_at: Date }>("SELECT id, item_title, kind, amount_inr, status, created_at FROM payment_submissions WHERE user_id = ? OR payer_email = ? ORDER BY id DESC LIMIT 20", [user.id, user.email]).catch(() => []),
  ]);
  return (
    <>
      <PageHead title={`Welcome, ${user.full_name}`} icon="services">Your client area.</PageHead>
      <div className={`${wrap} max-w-3xl`}>
        <div className="flex flex-wrap gap-3">
          <a href={wa(s, "Hi, I am a client of imhoq")} className="btn btn-primary">Message on WhatsApp</a>
          <a href={`tel:${s.phone}`} className="btn">Call {s.phone}</a>
          <Link href="/client/profile" className="btn">Edit my details</Link>
        </div>

        <h2 className="mt-10 font-display text-2xl font-bold text-ink">My projects</h2>
        {projects.length ? <div className="mt-3 grid gap-4">{projects.map((p) => (
          <section key={p.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-xl font-semibold text-ink">{p.title}</h3><span className="rounded-full border border-line px-3 py-0.5 text-sm font-semibold text-ink">{projLabel[p.status] ?? p.status}</span></div>
            {p.description && <p className="mt-2">{p.description}</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={Math.min(100, Math.max(0, p.progress))} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-ember" style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }} /></div>
            <p className="mt-1 text-sm">{p.progress}% done{p.due_on ? ` · Expected finish: ${fmtDate(p.due_on)}` : ""}</p>
            {updates.some((x) => x.project_id === p.id) && <ul className="mt-4 grid gap-2">{updates.filter((x) => x.project_id === p.id).slice(0, 10).map((x) => (
              <li key={x.id} className="border-l-2 border-ember pl-3 text-sm"><b className="text-ink">{fmtDate(x.created_at)}</b><br />{x.message}</li>))}</ul>}
            {files.some((f) => f.project_id === p.id) && <ul className="mt-4 flex flex-wrap gap-2">{files.filter((f) => f.project_id === p.id).map((f) => (
              <li key={f.id}><a href={f.file_url} target="_blank" rel="noreferrer" className="inline-block rounded-lg border border-line px-3 py-1 text-sm text-ink hover:border-ember">{fileLabel[f.kind] ?? "File"}: {f.title}</a></li>))}</ul>}
          </section>))}</div>
          : (
          <div className="mt-3 rounded-2xl border border-line bg-white p-6 text-center">
            <p>No projects yet. When your work starts, its progress and updates will appear here.</p>
            <Link href="/contact" className="btn btn-primary mt-4">Start a project</Link>
          </div>
        )}

        <h2 className="mt-10 font-display text-2xl font-bold text-ink">Invoices and files</h2>
        {files.length ? <ul className="mt-3 grid gap-2">{files.map((f) => (
          <li key={f.id} className="rounded-xl border border-line bg-white p-4"><a href={f.file_url} target="_blank" rel="noreferrer" className="font-semibold text-ink underline">{f.title}</a> · {fileLabel[f.kind] ?? "File"} · <span className="text-sm">{fmtDate(f.created_at)}</span></li>))}</ul>
          : <p className="mt-3">No invoices or files yet. Quotes, invoices and project files shared with you will appear here.</p>}

        <h2 className="mt-10 font-display text-2xl font-bold text-ink">My enquiries</h2>
        {leads.length ? <ul className="mt-3 grid gap-2">{leads.map((l) => (
          <li key={l.id} className="rounded-xl border border-line bg-white p-4"><b className="text-ink">{l.interest || l.source}</b> · {leadLabel[l.status] ?? l.status} · <span className="text-sm">{fmtDate(l.created_at)}</span>{l.message && <p className="mt-1 text-sm">{l.message}</p>}</li>))}</ul>
          : <p className="mt-3">No enquiries found for your email or phone yet. <Link href="/contact" className="underline">Send an enquiry</Link>.</p>}

        <h2 className="mt-10 font-display text-2xl font-bold text-ink">My payments and bookings</h2>
        {pays.length ? <ul className="mt-3 grid gap-2">{pays.map((p) => (
          <li key={p.id} className="rounded-xl border border-line bg-white p-4"><b className="text-ink">{p.item_title}</b> · ₹{p.amount_inr.toLocaleString("en-IN")} · {payLabel[p.status] ?? p.status} · <span className="text-sm">{fmtDate(p.created_at)}</span></li>))}</ul>
          : <p className="mt-3">No payments or bookings yet.</p>}

        <form action={logout} className="mt-10"><button className="btn">Log out</button></form>
      </div>
    </>
  );
}
