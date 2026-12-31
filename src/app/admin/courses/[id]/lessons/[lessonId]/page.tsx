import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { ConfirmButton } from "@/components/confirm-button";
import { saveLesson, deleteLesson, addResource, deleteResource } from "@/lib/admin-course-actions";
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink";

export default async function AdminLesson({ params, searchParams }: { params: Promise<{ id: string; lessonId: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireAdmin();
  const { id, lessonId } = await params;
  const q = await searchParams;
  const cid = Number(id) || 0, lid = Number(lessonId) || 0;
  const lesson = (await query<{ id: number; module_id: number; title: string; duration_minutes: number | null; is_free_preview: number; sort_order: number; body: string | null }>(
    "SELECT l.id, l.module_id, l.title, l.duration_minutes, l.is_free_preview, l.sort_order, c.body FROM lessons l LEFT JOIN lesson_content c ON c.lesson_id = l.id WHERE l.id = ? AND l.course_id = ?", [lid, cid]))[0];
  if (!lesson) notFound();
  const [modules, resources] = await Promise.all([
    query<{ id: number; title: string }>("SELECT id, title FROM modules WHERE course_id = ? ORDER BY sort_order, id", [cid]),
    query<{ id: number; title: string; file_url: string; kind: string }>("SELECT id, title, file_url, kind FROM resources WHERE lesson_id = ? ORDER BY id", [lid]),
  ]);
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href={`/admin/courses/${cid}`} className="text-sm hover:text-ink">Back to the course</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Edit lesson</h1>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Not saved: {q.err}</p>}
      <form action={saveLesson} className="mt-6 grid gap-4">
        <input type="hidden" name="course_id" value={cid} /><input type="hidden" name="id" value={lid} />
        <label className="text-sm font-semibold text-ink">Lesson name<input name="title" defaultValue={lesson.title} required className={input} /></label>
        <label className="text-sm font-semibold text-ink">Module<select name="module_id" defaultValue={lesson.module_id} className={input}>{modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-ink">Time in minutes (optional)<input type="number" min={0} name="duration_minutes" defaultValue={lesson.duration_minutes ?? ""} className={input} /></label>
          <label className="text-sm font-semibold text-ink">Order<input type="number" min={0} name="sort_order" defaultValue={lesson.sort_order} className={input} /></label>
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold text-ink"><input type="checkbox" name="is_free_preview" defaultChecked={Boolean(lesson.is_free_preview)} /> Free preview (anyone can open this lesson)</label>
        <label className="text-sm font-semibold text-ink">Lesson notes<textarea name="body" rows={14} defaultValue={lesson.body ?? ""} className={input} /></label>
        <div className="flex gap-3"><button className="btn btn-primary">Save lesson</button></div>
      </form>

      <h2 className="mt-12 border-b border-line pb-1 font-display text-2xl font-bold text-ink">PDFs, files and links</h2>
      <ul className="mt-4 grid gap-2">{resources.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
          <a href={r.file_url} target="_blank" rel="noreferrer" className="underline">{r.title}</a>
          <form action={deleteResource}><input type="hidden" name="course_id" value={cid} /><input type="hidden" name="lesson_id" value={lid} /><input type="hidden" name="id" value={r.id} /><ConfirmButton message="Delete this item?" className="btn !px-3 !py-1 text-xs">Delete</ConfirmButton></form>
        </li>))}
      </ul>
      <form action={addResource} className="mt-4 grid gap-3 rounded-2xl border border-line p-4">
        <input type="hidden" name="course_id" value={cid} /><input type="hidden" name="lesson_id" value={lid} />
        <label className="text-sm font-semibold text-ink">Name shown to students<input name="title" required className={input} /></label>
        <label className="text-sm font-semibold text-ink">Upload a PDF or image (max 5 MB)<input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={input} /></label>
        <label className="text-sm font-semibold text-ink">Or paste a link<input name="link" placeholder="https://" className={input} /></label>
        <div><button className="btn">Add</button></div>
      </form>

      <form action={deleteLesson} className="mt-12"><input type="hidden" name="course_id" value={cid} /><input type="hidden" name="id" value={lid} /><ConfirmButton message="Delete this lesson?" className="btn">Delete lesson</ConfirmButton></form>
    </div>
  );
}
