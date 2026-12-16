"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { requireAdmin } from "./auth";
import { saveUpload, deleteFileByUrl } from "./files";
import { notifyUser } from "./notify";

const STATUSES = ["planning", "in_progress", "review", "completed", "on_hold"];
const KINDS = ["invoice", "quote", "file"];
const t = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").replace(/\r/g, "").trim().slice(0, max);
const n = (fd: FormData, k: string) => { const v = Math.round(Number(fd.get(k))); return Number.isFinite(v) && v > 0 ? v : 0; };
const back = (uid: number, msg = "saved=1"): never => { revalidatePath("/", "layout"); redirect(`/admin/clients/${uid}?${msg}`); };
const bad = (uid: number, m: string): never => back(uid, `err=${encodeURIComponent(m)}`);

async function client(uid: number) {
  const u = (await query<{ id: number; email: string; full_name: string; role: string }>("SELECT id, email, full_name, role FROM users WHERE id = ?", [uid]))[0];
  if (!u) redirect("/admin/clients");
  return u;
}

export async function saveProject(fd: FormData) {
  await requireAdmin();
  const uid = n(fd, "user_id"), pid = n(fd, "id");
  const u = await client(uid);
  const title = t(fd, "title", 160), status = t(fd, "status", 20);
  if (!title) bad(uid, "Project needs a name.");
  if (!STATUSES.includes(status)) bad(uid, "Choose a status.");
  const progress = Math.min(100, Math.max(0, Math.round(Number(fd.get("progress")) || 0)));
  const due = /^\d{4}-\d{2}-\d{2}$/.test(t(fd, "due_on", 10)) ? t(fd, "due_on", 10) : null;
  const desc = t(fd, "description", 3000) || null;
  if (pid) {
    await run("UPDATE client_projects SET title = ?, description = ?, status = ?, progress = ?, due_on = ? WHERE id = ? AND user_id = ?", [title, desc, status, progress, due, pid, uid]);
  } else {
    await run("INSERT INTO client_projects (user_id, title, description, status, progress, due_on) VALUES (?, ?, ?, ?, ?, ?)", [uid, title, desc, status, progress, due]);
    await notifyUser(u.email, `New project started: ${title}`, `Hello ${u.full_name},\n\nYour project "${title}" is now in your client area. You can see updates and invoices there.`);
  }
  back(uid);
}

export async function deleteProject(fd: FormData) {
  await requireAdmin();
  const uid = n(fd, "user_id");
  await run("DELETE FROM client_projects WHERE id = ? AND user_id = ?", [n(fd, "id"), uid]);
  back(uid);
}

export async function addUpdate(fd: FormData) {
  await requireAdmin();
  const uid = n(fd, "user_id"), pid = n(fd, "project_id");
  const u = await client(uid);
  const p = (await query<{ title: string }>("SELECT title FROM client_projects WHERE id = ? AND user_id = ?", [pid, uid]))[0];
  const message = t(fd, "message", 3000);
  if (!p || !message) bad(uid, "Write the update text.");
  await run("INSERT INTO project_updates (project_id, message) VALUES (?, ?)", [pid, message]);
  if (fd.get("email_client")) await notifyUser(u.email, `Update on your project: ${p.title}`, `Hello ${u.full_name},\n\n${message}\n\nYou can see all updates in your client area on the website.`);
  back(uid);
}

export async function deleteUpdate(fd: FormData) {
  await requireAdmin();
  const uid = n(fd, "user_id");
  await run("DELETE x FROM project_updates x JOIN client_projects p ON p.id = x.project_id WHERE x.id = ? AND p.user_id = ?", [n(fd, "id"), uid]);
  back(uid);
}

export async function addClientFile(fd: FormData) {
  const admin = await requireAdmin();
  const uid = n(fd, "user_id");
  const u = await client(uid);
  const title = t(fd, "title", 160), kind = t(fd, "kind", 10), file = fd.get("file");
  if (!title) bad(uid, "File needs a name.");
  if (!KINDS.includes(kind)) bad(uid, "Choose a type.");
  if (!(file instanceof File) || file.size === 0) bad(uid, "Choose a PDF or image to upload.");
  let pid: number | null = n(fd, "project_id") || null;
  if (pid && !(await query<{ id: number }>("SELECT id FROM client_projects WHERE id = ? AND user_id = ?", [pid, uid])).length) pid = null;
  // Client files are private: only this client and the admin can open them.
  const r = await saveUpload(file as File, "client", admin.id, { isPublic: false });
  if ("error" in r) bad(uid, r.error);
  else {
    await run("INSERT INTO client_files (user_id, project_id, title, file_url, kind) VALUES (?, ?, ?, ?, ?)", [uid, pid, title, `/files/${r.id}`, kind]);
    if (fd.get("email_client")) await notifyUser(u.email, `New ${kind === "file" ? "file" : kind}: ${title}`, `Hello ${u.full_name},\n\nA new ${kind === "file" ? "file" : kind} "${title}" was added to your client area. Log in to the website to open it.`);
  }
  back(uid);
}

export async function deleteClientFile(fd: FormData) {
  await requireAdmin();
  const uid = n(fd, "user_id");
  const f = (await query<{ id: number; file_url: string }>("SELECT id, file_url FROM client_files WHERE id = ? AND user_id = ?", [n(fd, "id"), uid]))[0];
  if (f) { await run("DELETE FROM client_files WHERE id = ?", [f.id]); await deleteFileByUrl(f.file_url); }
  back(uid);
}
