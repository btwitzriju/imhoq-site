"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { query, run } from "./db";
import { requireAdmin } from "./auth";
import { notifyUser } from "./notify";

const num = (fd: FormData, k: string) => { const n = Math.round(Number(fd.get(k))); return Number.isFinite(n) && n > 0 ? n : 0; };

export async function enrollStudent(fd: FormData) {
  await requireAdmin();
  const uid = num(fd, "user_id"), cid = num(fd, "course_id");
  if (uid && cid) {
    await run("INSERT INTO enrollments (user_id, course_id, source) VALUES (?, ?, 'manual') ON DUPLICATE KEY UPDATE status = 'active'", [uid, cid]);
    const r = (await query<{ email: string; full_name: string; title: string }>("SELECT u.email, u.full_name, c.title FROM users u JOIN courses c ON c.id = ? WHERE u.id = ?", [cid, uid]))[0];
    if (r) await notifyUser(r.email, `You are enrolled: ${r.title}`, `Hello ${r.full_name},\n\nYou are now enrolled in ${r.title}. Log in to your student account to see your lessons and class schedule.`);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/students/${uid}?saved=1`);
}
export async function setEnrollment(fd: FormData) {
  await requireAdmin();
  const uid = num(fd, "user_id"), cid = num(fd, "course_id");
  const status = fd.get("status") === "revoked" ? "revoked" : "active";
  await run("UPDATE enrollments SET status = ? WHERE user_id = ? AND course_id = ?", [status, uid, cid]);
  revalidatePath("/", "layout");
  redirect(`/admin/students/${uid}?saved=1`);
}
export async function setUserRole(fd: FormData) {
  const admin = await requireAdmin();
  const uid = num(fd, "user_id");
  const role = String(fd.get("role"));
  if (uid && uid !== admin.id && ["student", "client", "admin"].includes(role)) await run("UPDATE users SET role = ? WHERE id = ?", [role, uid]);
  redirect(`/admin/students/${uid}?saved=1`);
}

// Certificates: the student asks, the admin approves. Approving creates the unique number.
export async function decideCertificate(fd: FormData) {
  await requireAdmin();
  const id = num(fd, "id");
  const c = (await query<{ status: string }>("SELECT status FROM certificates WHERE id = ?", [id]))[0];
  if (!c) redirect("/admin/certificates");
  if (fd.get("decision") === "approve") {
    const name = String(fd.get("student_name") ?? "").trim().slice(0, 120);
    for (let i = 0; i < 5; i++) {
      const no = `DC-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
      try {
        await run("UPDATE certificates SET status = 'approved', certificate_no = COALESCE(certificate_no, ?), issued_at = COALESCE(issued_at, UTC_TIMESTAMP()), student_name = COALESCE(NULLIF(?, ''), student_name) WHERE id = ?", [no, name, id]);
        break;
      } catch (e) {
        if ((e as { code?: string }).code !== "ER_DUP_ENTRY") throw e;
      }
    }
  } else {
    await run("UPDATE certificates SET status = 'rejected' WHERE id = ? AND status = 'pending'", [id]);
  }
  if (fd.get("decision") === "approve") {
    const r = (await query<{ email: string; full_name: string; certificate_no: string | null; course_title: string }>("SELECT u.email, u.full_name, c.certificate_no, c.course_title FROM certificates c JOIN users u ON u.id = c.user_id WHERE c.id = ? AND c.status = 'approved'", [id]))[0];
    if (r?.certificate_no) await notifyUser(r.email, `Your certificate is ready: ${r.course_title}`, `Hello ${r.full_name},\n\nYour certificate for ${r.course_title} is approved. Number: ${r.certificate_no}.\nOpen it, print it or save it as PDF from your student account.`);
  }
  revalidatePath("/", "layout");
  redirect("/admin/certificates?saved=1");
}
