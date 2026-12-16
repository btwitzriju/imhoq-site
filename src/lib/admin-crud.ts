"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { requireAdmin } from "./auth";
import { ENTITIES, slugify, type EField } from "./entities";
import { saveUpload, deleteFileByUrl } from "./files";

const LIMIT: Record<string, number> = { text: 200, slug: 80, select: 80, textarea: 8000, lines: 4000 };

export async function saveEntity(fd: FormData) {
  const admin = await requireAdmin();
  const key = String(fd.get("entity") ?? "");
  const ent = ENTITIES[key];
  if (!ent) redirect("/admin");
  const id = Number(fd.get("id")) || 0;
  const back = `/admin/${key}/${id || "new"}`;
  const errors: string[] = [];
  const existing = id ? (await query<Record<string, unknown>>(`SELECT * FROM ${ent.table} WHERE id = ?`, [id]))[0] : undefined;
  if (id && !existing) redirect(`/admin/${key}`);

  const cols: string[] = [];
  const vals: unknown[] = [];
  const oldFiles: string[] = [];
  for (const f of ent.fields as EField[]) {
    if (f.type === "image") {
      const file = fd.get("file__" + f.name);
      const old = String(existing?.[f.name] ?? "");
      if (file instanceof File && file.size > 0) {
        const r = await saveUpload(file, ent.key, admin.id, { imageOnly: true });
        if ("error" in r) { errors.push(`${f.label}: ${r.error}`); continue; }
        cols.push(f.name); vals.push(`/files/${r.id}`);
        if (old) oldFiles.push(old);
      } else if (fd.get("clear__" + f.name)) {
        cols.push(f.name); vals.push(null);
        if (old) oldFiles.push(old);
      }
      continue;
    }
    if (f.type === "toggle") { cols.push(f.name); vals.push(fd.get(f.name) ? 1 : 0); continue; }
    if (f.type === "number") {
      const raw = String(fd.get(f.name) ?? "").trim();
      if (raw === "") { cols.push(f.name); vals.push(f.nullable ? null : 0); continue; }
      const n = Math.round(Number(raw));
      if (!Number.isFinite(n) || n < 0 || n > 10_000_000) { errors.push(`${f.label}: enter a whole number.`); continue; }
      cols.push(f.name); vals.push(n); continue;
    }
    if (f.type === "date") {
      const raw = String(fd.get(f.name) ?? "").trim();
      cols.push(f.name); vals.push(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null); continue;
    }
    let v = String(fd.get(f.name) ?? "").replace(/\r/g, "").trim().slice(0, LIMIT[f.type] ?? 200);
    if (f.type === "slug") {
      v = slugify(v || String(fd.get("title") ?? ""));
    }
    if (f.type === "select" && v && f.options && !f.options.includes(v)) { errors.push(`${f.label}: choose from the list.`); continue; }
    if (f.name === "live_url" && v && !/^https?:\/\/\S+$/i.test(v)) { errors.push(`${f.label}: must start with http:// or https://`); continue; }
    if (f.required && !v) { errors.push(`${f.label} is required.`); continue; }
    if (f.type === "lines") v = JSON.stringify(v.split("\n").map((s) => s.trim()).filter(Boolean));
    cols.push(f.name); vals.push(v === "" && f.type !== "text" ? null : v);
  }
  if (errors.length) redirect(`${back}?err=${encodeURIComponent(errors.join(" | "))}`);

  let newId = id;
  try {
    if (id) {
      await run(`UPDATE ${ent.table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, [...vals, id]);
    } else {
      const res = await run(`INSERT INTO ${ent.table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, vals);
      newId = res.insertId;
    }
    if (key === "blog") await run("UPDATE blog_posts SET published_at = CASE WHEN is_published = 1 THEN COALESCE(published_at, UTC_TIMESTAMP()) ELSE published_at END WHERE id = ?", [newId]);
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") redirect(`${back}?err=${encodeURIComponent("That page address is already used. Please change it.")}`);
    console.error(e);
    redirect(`${back}?err=${encodeURIComponent("Could not save. Please try again.")}`);
  }
  for (const u of oldFiles) await deleteFileByUrl(u);
  revalidatePath("/", "layout");
  redirect(key === "courses" ? `/admin/courses/${newId}?saved=1` : `/admin/${key}?saved=1`);
}

export async function deleteEntity(fd: FormData) {
  await requireAdmin();
  const key = String(fd.get("entity") ?? "");
  const ent = ENTITIES[key];
  const id = Number(fd.get("id"));
  if (!ent || !id) redirect("/admin");
  const row = (await query<Record<string, unknown>>(`SELECT * FROM ${ent.table} WHERE id = ?`, [id]))[0];
  if (row) {
    if (key === "courses") {
      const res = await query<{ file_url: string }>("SELECT r.file_url FROM resources r JOIN lessons l ON l.id = r.lesson_id WHERE l.course_id = ?", [id]);
      for (const r of res) await deleteFileByUrl(r.file_url);
    }
    await run(`DELETE FROM ${ent.table} WHERE id = ?`, [id]);
    for (const f of ent.fields) if (f.type === "image" && row[f.name]) await deleteFileByUrl(String(row[f.name]));
  }
  revalidatePath("/", "layout");
  redirect(`/admin/${key}?deleted=1`);
}
