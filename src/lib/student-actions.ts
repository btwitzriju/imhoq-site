"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { currentUser, requireStudent, requireClient } from "./auth";
import { saveUpload, deleteFileByUrl } from "./files";
import { courseEnd } from "./learn";

const phoneOk = (p: string) => /^[+]?[0-9 ()-]{7,18}$/.test(p);

export async function updateProfile(fd: FormData) {
  const BACK = fd.get("back") === "/client/profile" ? "/client/profile" : "/dreamcatcher/account/profile";
  // The form's area must match the role: clients use the client profile,
  // students the student profile; admin/team are sent to the CRM.
  const u = BACK === "/client/profile" ? await requireClient() : await requireStudent();
  const name = String(fd.get("name") ?? "").trim().slice(0, 120), phone = String(fd.get("phone") ?? "").trim().slice(0, 20);
  if (name.length < 2) redirect(`${BACK}?err=${encodeURIComponent("Please enter your name.")}`);
  if (!phoneOk(phone)) redirect(`${BACK}?err=${encodeURIComponent("Please enter a valid phone number.")}`);
  let avatar: string | null | undefined;
  const file = fd.get("photo");
  if (file instanceof File && file.size > 0) {
    // The photo must be 100 KB or smaller. The browser shrinks it first; this is the server-side check.
    const r = await saveUpload(file, "avatar", u.id, { imageOnly: true, maxBytes: 100 * 1024, isPublic: false });
    if ("error" in r) redirect(`${BACK}?err=${encodeURIComponent("Photo: " + r.error + " Please choose a smaller photo.")}`);
    avatar = `/files/${r.id}`;
  } else if (fd.get("remove_photo")) avatar = null;
  await run("UPDATE users SET full_name = ?, phone = ? WHERE id = ?", [name, phone, u.id]);
  if (avatar !== undefined) {
    await run("UPDATE users SET avatar_path = ? WHERE id = ?", [avatar, u.id]);
    if (u.avatar_path) await deleteFileByUrl(u.avatar_path);
  }
  revalidatePath("/", "layout");
  redirect(`${BACK}?saved=1`);
}

export async function toggleProgress(fd: FormData) {
  const u = await currentUser();
  if (!u) redirect("/dreamcatcher/login");
  if (u.role !== "student") return; // progress belongs to students only
  const lid = Number(fd.get("lesson_id")) || 0;
  const l = (await query<{ id: number; course_id: number }>("SELECT id, course_id FROM lessons WHERE id = ?", [lid]))[0];
  if (!l) return;
  const en = await query<{ id: number }>("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'active'", [u.id, l.course_id]);
  if (!en.length) return;
  if (fd.get("done") === "1") await run("INSERT IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)", [u.id, lid]);
  else await run("DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?", [u.id, lid]);
  revalidatePath("/dreamcatcher", "layout");
}

export async function requestCertificate(fd: FormData) {
  const u = await requireStudent();
  const cid = Number(fd.get("course_id")) || 0;
  const r = (await query<{ title: string; duration_days: number | null; starts_on: Date | null; enrolled_at: Date }>(
    "SELECT c.title, c.duration_days, c.starts_on, e.enrolled_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND e.course_id = ? AND e.status = 'active'", [u.id, cid]))[0];
  if (!r) redirect("/dreamcatcher/account");
  const end = courseEnd(r.enrolled_at, r.starts_on, r.duration_days);
  if (end && end.getTime() > Date.now()) redirect("/dreamcatcher/account?err=" + encodeURIComponent("The course is not finished yet."));
  await run("INSERT INTO certificates (user_id, course_id, student_name, course_title) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = IF(status = 'rejected', 'pending', status)", [u.id, cid, u.full_name, r.title]);
  revalidatePath("/dreamcatcher", "layout");
  redirect("/dreamcatcher/account?saved=1");
}
