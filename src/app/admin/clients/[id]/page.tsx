import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { ConfirmButton } from "@/components/confirm-button";
import { saveProject, deleteProject, addUpdate, deleteUpdate, addClientFile, deleteClientFile } from "@/lib/admin-client-actions";
import { fmtDate } from "@/lib/learn";
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink";
const h2 = "mt-12 border-b border-line pb-1 font-display text-2xl font-bold text-ink";
const STATUS: [string, string][] = [["planning", "Planning"], ["in_progress", "In progress"], ["review", "In review"], ["completed", "Completed"], ["on_hold", "On hold"]];

type P = { id: number; title: string; description: string | null; status: string; progress: number; due_on: Date | null };
function ProjectFields({ p, uid }: { p?: P; uid: number }) {
  return (<>
    <input type="hidden" name="user_id" value={uid} />{p && <input type="hidden" name="id" value={p.id} />}
    <label className="text-sm font-semibold text-ink sm:col-span-2">Project name<input name="title" defaultValue={p?.title ?? ""} required className={input} /></label>
    <label className="text-sm font-semibold text-ink sm:col-span-2">Description<textarea name="description" rows={3} defaultValue={p?.description ?? ""} className={input} /></label>
    <label className="text-sm font-semibold text-ink">Status<select name="status" defaultValue={p?.status ?? "planning"} className={input}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm font-semibold text-ink">Progress (0 to 100)<input type="number" name="progress" min={0} max={100} defaultValue={p?.progress ?? 0} className={input} /></label>
    <label className="text-sm font-semibold text-ink">Expected finish date (optional)<input type="date" name="due_on" defaultValue={p?.due_on ? new Date(p.due_on).toISOString().slice(0, 10) : ""} className={input} /></label>
  </>);
}

export default async function AdminClient({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const q = await searchParams;
  const uid = Number(id) || 0;
  const u = (await query<{ id: number; full_name: string; email: string; phone: string | null; role: string }>("SELECT id, full_name, email, phone, role FROM users WHERE id = ?", [uid]))[0];
  if (!u) notFound();
  const [projects, updates, files] = await Promise.all([
    query<P>("SELECT id, title, description, status, progress, due_on FROM client_projects WHERE user_id = ? ORDER BY id DESC", [uid]),
    query<{ id: number; project_id: number; message: string; created_at: Date }>("SELECT x.id, x.project_id, x.message, x.created_at FROM project_updates x JOIN client_projects p ON p.id = x.project_id WHERE p.user_id = ? ORDER BY x.id DESC", [uid]),
    query<{ id: number; project_id: number | null; title: string; file_url: string; kind: string; created_at: Date }>("SELECT id, project_id, title, file_url, kind, created_at FROM client_files WHERE user_id = ? ORDER BY id DESC", [uid]),
  ]);
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/admin/clients" className="text-sm hover:text-ink">Back to Clients</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{u.full_name}</h1>
      <p>{u.email} · {u.phone ?? "no phone"} · account type: {u.role}</p>
      {u.role === "student" && <p className="mt-2 rounded-lg border border-ember p-3">This person is a student account. They only see projects in the client area after you set the account type to client (Students &gt; open this person).</p>}
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Not saved: {q.err}</p>}

      <h2 className={h2}>Add a project</h2>
      <form action={saveProject} className="mt-4 grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2"><ProjectFields uid={uid} /><div><button className="btn btn-primary">Add project</button></div></form>

      <h2 className={h2}>Projects ({projects.length})</h2>
      <div className="mt-4 grid gap-6">{projects.map((p) => (
        <section key={p.id} className="rounded-2xl border border-line bg-white p-5">
          <details>
            <summary className="cursor-pointer font-display text-xl font-semibold text-ink">{p.title} <span className="font-sans text-sm font-normal">· {STATUS.find(([v]) => v === p.status)?.[1]} · {p.progress}%</span></summary>
            <form action={saveProject} className="mt-4 grid gap-3 sm:grid-cols-2"><ProjectFields p={p} uid={uid} /><div><button className="btn">Save project</button></div></form>
            <form action={deleteProject} className="mt-3"><input type="hidden" name="user_id" value={uid} /><input type="hidden" name="id" value={p.id} /><ConfirmButton message="Delete this project and its updates?" className="text-xs underline">Delete project</ConfirmButton></form>
          </details>
          <h3 className="mt-5 font-semibold text-ink">Updates</h3>
          <ul className="mt-2 grid gap-2">{updates.filter((x) => x.project_id === p.id).map((x) => (
            <li key={x.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-line p-3 text-sm">
              <span><b className="text-ink">{fmtDate(x.created_at)}</b><br />{x.message}</span>
              <form action={deleteUpdate}><input type="hidden" name="user_id" value={uid} /><input type="hidden" name="id" value={x.id} /><ConfirmButton message="Delete this update?" className="text-xs underline">Delete</ConfirmButton></form>
            </li>))}
          </ul>
          <form action={addUpdate} className="mt-3 grid gap-2">
            <input type="hidden" name="user_id" value={uid} /><input type="hidden" name="project_id" value={p.id} />
            <label className="text-sm font-semibold text-ink">New update<textarea name="message" rows={3} required className={input} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="email_client" defaultChecked /> Also email this update to the client</label>
            <div><button className="btn !px-4 !py-2 text-sm">Post update</button></div>
          </form>
        </section>))}
      </div>

      <h2 className={h2}>Invoices and files</h2>
      <ul className="mt-4 grid gap-2">{files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
          <span><a href={f.file_url} target="_blank" rel="noreferrer" className="underline">{f.title}</a> · {f.kind} · {fmtDate(f.created_at)}{f.project_id ? ` · ${projects.find((p) => p.id === f.project_id)?.title ?? ""}` : ""}</span>
          <form action={deleteClientFile}><input type="hidden" name="user_id" value={uid} /><input type="hidden" name="id" value={f.id} /><ConfirmButton message="Delete this file?" className="btn !px-3 !py-1 text-xs">Delete</ConfirmButton></form>
        </li>))}
      </ul>
      {!files.length && <p className="mt-3">No files yet.</p>}
      <form action={addClientFile} className="mt-4 grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2">
        <input type="hidden" name="user_id" value={uid} />
        <label className="text-sm font-semibold text-ink">Name shown to the client<input name="title" required className={input} placeholder="Invoice 001" /></label>
        <label className="text-sm font-semibold text-ink">Type<select name="kind" className={input}><option value="invoice">Invoice</option><option value="quote">Quote</option><option value="file">Other file</option></select></label>
        <label className="text-sm font-semibold text-ink">Project (optional)<select name="project_id" className={input}><option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <label className="text-sm font-semibold text-ink">PDF or image (max 5 MB)<input type="file" name="file" required accept="application/pdf,image/png,image/jpeg,image/webp" className={input} /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="email_client" defaultChecked /> Also email the client</label>
        <div><button className="btn btn-primary">Upload</button></div>
      </form>
    </div>
  );
}
