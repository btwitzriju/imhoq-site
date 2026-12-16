"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { requireAdmin } from "./auth";
import { saveUpload, deleteFileByUrl } from "./files";

const t = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").replace(/\r/g, "").trim().slice(0, max);
const num = (fd: FormData, k: string) => { const n = Math.round(Number(fd.get(k))); return Number.isFinite(n) && n >= 0 && n < 100000 ? n : 0; };
const url = (v: string) => (v === "" || /^https?:\/\/\S+$/i.test(v) ? v : null);
const done: (path: string, msg?: string) => never = (path, msg = "saved=1") => { revalidatePath("/", "layout"); redirect(`${path}${path.includes("?") ? "&" : "?"}${msg}`); };
const bad: (path: string, msg: string) => never = (path, msg) => redirect(`${path}${path.includes("?") ? "&" : "?"}err=${encodeURIComponent(msg)}`);

export async function saveCoursePrivate(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id"), back = `/admin/courses/${id}`;
  const g = url(t(fd, "group_link", 255)), l = url(t(fd, "live_class_link", 255));
  if (g === null || l === null) bad(back, "Links must start with http:// or https://");
  await run("INSERT INTO course_private (course_id, group_link, live_class_link) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE group_link = VALUES(group_link), live_class_link = VALUES(live_class_link)", [id, g || null, l || null]);
  done(back);
}

export async function addClassSession(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id"), back = `/admin/courses/${id}`;
  const title = t(fd, "title", 160), start = t(fd, "starts_at", 20), end = t(fd, "ends_at", 20), link = url(t(fd, "join_link", 255));
  if (!title || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) bad(back, "Class needs a name and a start date and time.");
  if (link === null) bad(back, "Join link must start with http:// or https://");
  // The admin types Indian time; it is stored as UTC.
  const s = new Date(`${start}:00+05:30`);
  const e = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(end) ? new Date(`${end}:00+05:30`) : null;
  await run("INSERT INTO class_sessions (course_id, title, starts_at, ends_at, join_link, note) VALUES (?, ?, ?, ?, ?, ?)", [id, title, s, e, link || null, t(fd, "note", 500) || null]);
  done(back);
}
export async function deleteClassSession(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id");
  await run("DELETE FROM class_sessions WHERE id = ? AND course_id = ?", [num(fd, "id"), id]);
  done(`/admin/courses/${id}`);
}

export async function addModule(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id"), title = t(fd, "title", 160);
  if (!title) bad(`/admin/courses/${id}`, "Module needs a name.");
  const n = (await query<{ n: number }>("SELECT COALESCE(MAX(sort_order), 0) + 10 AS n FROM modules WHERE course_id = ?", [id]))[0].n;
  await run("INSERT INTO modules (course_id, title, sort_order) VALUES (?, ?, ?)", [id, title, n]);
  done(`/admin/courses/${id}`);
}
export async function saveModule(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id"), title = t(fd, "title", 160);
  if (!title) bad(`/admin/courses/${id}`, "Module needs a name.");
  await run("UPDATE modules SET title = ?, sort_order = ? WHERE id = ? AND course_id = ?", [title, num(fd, "sort_order"), num(fd, "id"), id]);
  done(`/admin/courses/${id}`);
}
export async function deleteModule(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "course_id");
  const files = await query<{ file_url: string }>("SELECT r.file_url FROM resources r JOIN lessons l ON l.id = r.lesson_id WHERE l.module_id = ? AND l.course_id = ?", [num(fd, "id"), id]);
  for (const f of files) await deleteFileByUrl(f.file_url);
  await run("DELETE FROM modules WHERE id = ? AND course_id = ?", [num(fd, "id"), id]);
  done(`/admin/courses/${id}`);
}

export async function addLesson(fd: FormData) {
  await requireAdmin();
  const cid = num(fd, "course_id"), mid = num(fd, "module_id"), title = t(fd, "title", 160);
  if (!title) bad(`/admin/courses/${cid}`, "Lesson needs a name.");
  const m = (await query<{ id: number }>("SELECT id FROM modules WHERE id = ? AND course_id = ?", [mid, cid]))[0];
  if (!m) bad(`/admin/courses/${cid}`, "Module not found.");
  const n = (await query<{ n: number }>("SELECT COALESCE(MAX(sort_order), 0) + 10 AS n FROM lessons WHERE module_id = ?", [mid]))[0].n;
  const res = await run("INSERT INTO lessons (module_id, course_id, title, sort_order) VALUES (?, ?, ?, ?)", [mid, cid, title, n]);
  await run("INSERT INTO lesson_content (lesson_id, body) VALUES (?, '')", [res.insertId]);
  revalidatePath("/", "layout");
  redirect(`/admin/courses/${cid}/lessons/${res.insertId}`);
}

export async function saveLesson(fd: FormData) {
  await requireAdmin();
  const cid = num(fd, "course_id"), lid = num(fd, "id"), back = `/admin/courses/${cid}/lessons/${lid}`;
  const title = t(fd, "title", 160);
  if (!title) bad(back, "Lesson needs a name.");
  const mod = (await query<{ id: number }>("SELECT id FROM modules WHERE id = ? AND course_id = ?", [num(fd, "module_id"), cid]))[0];
  if (!mod) bad(back, "Choose a module.");
  const mins = String(fd.get("duration_minutes") ?? "").trim() === "" ? null : num(fd, "duration_minutes");
  await run("UPDATE lessons SET title = ?, module_id = ?, duration_minutes = ?, is_free_preview = ?, sort_order = ? WHERE id = ? AND course_id = ?", [title, mod.id, mins, fd.get("is_free_preview") ? 1 : 0, num(fd, "sort_order"), lid, cid]);
  await run("INSERT INTO lesson_content (lesson_id, body) VALUES (?, ?) ON DUPLICATE KEY UPDATE body = VALUES(body)", [lid, t(fd, "body", 60000)]);
  done(back);
}
export async function deleteLesson(fd: FormData) {
  await requireAdmin();
  const cid = num(fd, "course_id"), lid = num(fd, "id");
  const files = await query<{ file_url: string }>("SELECT file_url FROM resources WHERE lesson_id = ?", [lid]);
  for (const f of files) await deleteFileByUrl(f.file_url);
  await run("DELETE FROM lessons WHERE id = ? AND course_id = ?", [lid, cid]);
  done(`/admin/courses/${cid}`);
}

export async function addResource(fd: FormData) {
  const admin = await requireAdmin();
  const cid = num(fd, "course_id"), lid = num(fd, "lesson_id"), back = `/admin/courses/${cid}/lessons/${lid}`;
  const title = t(fd, "title", 160), link = t(fd, "link", 255);
  const file = fd.get("file");
  if (!title) bad(back, "Resource needs a name.");
  const ok = (await query<{ id: number }>("SELECT id FROM lessons WHERE id = ? AND course_id = ?", [lid, cid]))[0];
  if (!ok) bad(back, "Lesson not found.");
  if (file instanceof File && file.size > 0) {
    // Course files are private: only enrolled students and the admin can open them.
    const r = await saveUpload(file, "resource", admin.id, { isPublic: false });
    if ("error" in r) bad(back, r.error);
    else await run("INSERT INTO resources (lesson_id, title, file_url, kind) VALUES (?, ?, ?, ?)", [lid, title, `/files/${r.id}`, r.mime === "application/pdf" ? "pdf" : "file"]);
  } else if (link) {
    if (!/^https?:\/\/\S+$/i.test(link)) bad(back, "Link must start with http:// or https://");
    await run("INSERT INTO resources (lesson_id, title, file_url, kind) VALUES (?, ?, ?, 'link')", [lid, title, link]);
  } else bad(back, "Upload a PDF or image, or paste a link.");
  done(back);
}
export async function deleteResource(fd: FormData) {
  await requireAdmin();
  const cid = num(fd, "course_id"), lid = num(fd, "lesson_id");
  const r = (await query<{ file_url: string }>("SELECT r.file_url FROM resources r JOIN lessons l ON l.id = r.lesson_id WHERE r.id = ? AND l.id = ? AND l.course_id = ?", [num(fd, "id"), lid, cid]))[0];
  if (r) { await run("DELETE FROM resources WHERE id = ?", [num(fd, "id")]); await deleteFileByUrl(r.file_url); }
  done(`/admin/courses/${cid}/lessons/${lid}`);
}
