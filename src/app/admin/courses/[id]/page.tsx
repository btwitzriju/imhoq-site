import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { EntityForm } from "@/components/entity-form";
import { ConfirmButton } from "@/components/confirm-button";
import { saveCoursePrivate, addClassSession, deleteClassSession, addModule, saveModule, deleteModule, addLesson } from "@/lib/admin-course-actions";
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink";
const h2 = "mt-12 border-b border-line pb-1 font-display text-2xl font-bold text-ink";
const ist = (d: unknown) => new Date(d as string).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function AdminCourse({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const q = await searchParams;
  const flash = (<>
    {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
    {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Not saved: {q.err}</p>}
  </>);
  if (id === "new") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link href="/admin/courses" className="text-sm hover:text-ink">Back to Courses</Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Add course</h1>
        {flash}
        <p className="mt-3">Save the course first. Then you can add modules, lessons, class schedule and group links.</p>
        <EntityForm entity="courses" row={null} />
      </div>
    );
  }
  const cid = Number(id) || 0;
  const course = (await query<Record<string, unknown>>("SELECT * FROM courses WHERE id = ?", [cid]))[0];
  if (!course) notFound();
  const [priv, classes, modules, lessons, students] = await Promise.all([
    query<{ group_link: string | null; live_class_link: string | null }>("SELECT group_link, live_class_link FROM course_private WHERE course_id = ?", [cid]),
    query<{ id: number; title: string; starts_at: string; join_link: string | null }>("SELECT id, title, starts_at, join_link FROM class_sessions WHERE course_id = ? ORDER BY starts_at DESC LIMIT 50", [cid]),
    query<{ id: number; title: string; sort_order: number }>("SELECT id, title, sort_order FROM modules WHERE course_id = ? ORDER BY sort_order, id", [cid]),
    query<{ id: number; module_id: number; title: string; is_free_preview: number }>("SELECT id, module_id, title, is_free_preview FROM lessons WHERE course_id = ? ORDER BY sort_order, id", [cid]),
    query<{ id: number; full_name: string; email: string; student_no: string | null }>("SELECT u.id, u.full_name, u.email, u.student_no FROM enrollments e JOIN users u ON u.id = e.user_id WHERE e.course_id = ? AND e.status = 'active' ORDER BY e.enrolled_at DESC LIMIT 200", [cid]),
  ]);
  const p = priv[0];
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/admin/courses" className="text-sm hover:text-ink">Back to Courses</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Edit course: {String(course.title)}</h1>
      {flash}
      <EntityForm entity="courses" row={course} />

      <h2 className={h2}>Group and live class links (only enrolled students see these)</h2>
      <form action={saveCoursePrivate} className="mt-4 grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="course_id" value={cid} />
        <label className="text-sm font-semibold text-ink">WhatsApp or Telegram group link<input name="group_link" defaultValue={p?.group_link ?? ""} className={input} /></label>
        <label className="text-sm font-semibold text-ink">Common live class link (Meet or Zoom)<input name="live_class_link" defaultValue={p?.live_class_link ?? ""} className={input} /></label>
        <div><button className="btn">Save links</button></div>
      </form>

      <h2 className={h2}>Class schedule (time in Indian time)</h2>
      <form action={addClassSession} className="mt-4 grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2">
        <input type="hidden" name="course_id" value={cid} />
        <label className="text-sm font-semibold text-ink">Class name<input name="title" required className={input} /></label>
        <label className="text-sm font-semibold text-ink">Join link (optional)<input name="join_link" className={input} /></label>
        <label className="text-sm font-semibold text-ink">Starts<input type="datetime-local" name="starts_at" required className={input} /></label>
        <label className="text-sm font-semibold text-ink">Ends (optional)<input type="datetime-local" name="ends_at" className={input} /></label>
        <label className="text-sm font-semibold text-ink sm:col-span-2">Note (optional)<input name="note" className={input} /></label>
        <div><button className="btn btn-primary">Add class</button></div>
      </form>
      <ul className="mt-4 grid gap-2">{classes.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
          <span><b className="text-ink">{c.title}</b> · {ist(c.starts_at)}</span>
          <form action={deleteClassSession}><input type="hidden" name="course_id" value={cid} /><input type="hidden" name="id" value={c.id} /><ConfirmButton message="Delete this class?" className="btn !px-3 !py-1 text-xs">Delete</ConfirmButton></form>
        </li>))}
      </ul>

      <h2 className={h2}>Modules and lessons</h2>
      <p className="mt-2">Students see these after they are enrolled. Add notes and PDFs inside each lesson.</p>
      <div className="mt-4 grid gap-5">
        {modules.map((m) => (
          <div key={m.id} className="rounded-2xl border border-line p-4">
            <form action={saveModule} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="course_id" value={cid} /><input type="hidden" name="id" value={m.id} />
              <label className="grow text-sm font-semibold text-ink">Module name<input name="title" defaultValue={m.title} className={input} /></label>
              <label className="w-24 text-sm font-semibold text-ink">Order<input type="number" name="sort_order" defaultValue={m.sort_order} className={input} /></label>
              <button className="btn !px-4 !py-2 text-sm">Save</button>
            </form>
            <form action={deleteModule} className="mt-2"><input type="hidden" name="course_id" value={cid} /><input type="hidden" name="id" value={m.id} /><ConfirmButton message="Delete this module and all its lessons?" className="text-xs underline">Delete module</ConfirmButton></form>
            <ul className="mt-3 grid gap-1">{lessons.filter((l) => l.module_id === m.id).map((l) => (
              <li key={l.id}><Link href={`/admin/courses/${cid}/lessons/${l.id}`} className="underline">{l.title}</Link>{l.is_free_preview ? " (free preview)" : ""}</li>))}
            </ul>
            <form action={addLesson} className="mt-3 flex flex-wrap items-end gap-2">
              <input type="hidden" name="course_id" value={cid} /><input type="hidden" name="module_id" value={m.id} />
              <label className="grow text-sm font-semibold text-ink">New lesson name<input name="title" required className={input} /></label>
              <button className="btn !px-4 !py-2 text-sm">Add lesson</button>
            </form>
          </div>))}
      </div>
      <form action={addModule} className="mt-5 flex flex-wrap items-end gap-2">
        <input type="hidden" name="course_id" value={cid} />
        <label className="grow text-sm font-semibold text-ink">New module name<input name="title" required className={input} /></label>
        <button className="btn btn-primary">Add module</button>
      </form>

      <h2 className={h2}>Enrolled students ({students.length})</h2>
      <ul className="mt-3 grid gap-1">{students.map((s) => <li key={s.id}><Link href={`/admin/students/${s.id}`} className="underline">{s.full_name}</Link> · {s.student_no ?? "-"} · {s.email}</li>)}</ul>
      {!students.length && <p className="mt-3">No students yet. Approve a payment, or enrol a student from the Students page.</p>}
    </div>
  );
}
