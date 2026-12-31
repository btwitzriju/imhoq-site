import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { enrollStudent, setEnrollment, setUserRole } from "@/lib/admin-student-actions";
export const dynamic = "force-dynamic";

const input = "mt-1 rounded-lg border border-line bg-white px-3 py-2 text-ink";
export default async function Student({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const q = await searchParams;
  const uid = Number(id) || 0;
  const [u, me] = await Promise.all([
    query<{ id: number; email: string; full_name: string; phone: string | null; student_no: string | null; role: string; created_at: string }>("SELECT id, email, full_name, phone, student_no, role, created_at FROM users WHERE id = ?", [uid]).then((r) => r[0]),
    currentUser(),
  ]);
  if (!u) notFound();
  const [enr, courses] = await Promise.all([
    query<{ course_id: number; title: string; status: string; source: string; enrolled_at: string }>("SELECT e.course_id, c.title, e.status, e.source, e.enrolled_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? ORDER BY e.enrolled_at DESC", [uid]),
    query<{ id: number; title: string }>("SELECT id, title FROM courses ORDER BY sort_order, id"),
  ]);
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/admin/students" className="text-sm hover:text-ink">Back to Students</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{u.full_name}</h1>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      <dl className="mt-5 grid gap-3 rounded-2xl border border-line p-5 sm:grid-cols-2">
        <div><dt className="font-semibold text-ink">Student ID</dt><dd>{u.student_no ?? "-"}</dd></div>
        <div><dt className="font-semibold text-ink">Email</dt><dd>{u.email}</dd></div>
        <div><dt className="font-semibold text-ink">Phone</dt><dd>{u.phone ?? "-"}</dd></div>
        <div><dt className="font-semibold text-ink">Joined</dt><dd>{new Date(u.created_at).toLocaleDateString("en-IN")}</dd></div>
      </dl>

      <h2 className="mt-10 font-display text-2xl font-bold text-ink">Courses</h2>
      <ul className="mt-3 grid gap-2">{enr.map((e) => (
        <li key={e.course_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
          <span><b className="text-ink">{e.title}</b> · {e.status} · {e.source}</span>
          <form action={setEnrollment}><input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="course_id" value={e.course_id} />
            <button name="status" value={e.status === "active" ? "revoked" : "active"} className="btn !px-3 !py-1 text-xs">{e.status === "active" ? "Remove access" : "Give access again"}</button></form>
        </li>))}
      </ul>
      {!enr.length && <p className="mt-3">Not enrolled in any course.</p>}
      <form action={enrollStudent} className="mt-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="user_id" value={u.id} />
        <label className="text-sm font-semibold text-ink">Enrol in a course (for cash or direct payments)<br /><select name="course_id" className={input}>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
        <button className="btn btn-primary">Enrol</button>
      </form>

      {me && me.id !== u.id && (
        <form action={setUserRole} className="mt-10 flex flex-wrap items-end gap-2">
          <input type="hidden" name="user_id" value={u.id} />
          <label className="text-sm font-semibold text-ink">Account type<br /><select name="role" defaultValue={u.role} className={input}><option>student</option><option>client</option><option>admin</option></select></label>
          <button className="btn">Change</button>
        </form>)}
    </div>
  );
}
