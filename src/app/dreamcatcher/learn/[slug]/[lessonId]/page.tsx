import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { toggleProgress } from "@/lib/student-actions";
import { RichText } from "@/components/rich-text";
export const metadata = { title: "Lesson | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Lesson({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const lid = Number(lessonId) || 0;
  const l = (await query<{ id: number; title: string; course_id: number; is_free_preview: number; body: string | null; course: string }>(
    "SELECT l.id, l.title, l.course_id, l.is_free_preview, c.title AS course, lc.body FROM lessons l JOIN courses c ON c.id = l.course_id AND c.slug = ? LEFT JOIN lesson_content lc ON lc.lesson_id = l.id WHERE l.id = ?", [slug, lid]))[0];
  if (!l) notFound();
  const user = await currentUser();
  const enrolled = !!user && (user.role === "admin" || (await query<{ id: number }>("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'active'", [user.id, l.course_id])).length > 0);
  if (!enrolled && !l.is_free_preview)
    redirect(user ? `/dreamcatcher/courses/${slug}` : `/dreamcatcher/login?next=${encodeURIComponent(`/dreamcatcher/learn/${slug}/${lid}`)}`);
  const [resources, done] = await Promise.all([
    query<{ id: number; title: string; file_url: string; kind: string }>("SELECT id, title, file_url, kind FROM resources WHERE lesson_id = ? ORDER BY id", [lid]),
    user ? query<{ lesson_id: number }>("SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?", [user.id, lid]) : Promise.resolve([]),
  ]);
  const isDone = done.length > 0;
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href={enrolled ? `/dreamcatcher/learn/${slug}` : `/dreamcatcher/courses/${slug}`} className="text-sm hover:text-ink">Back to {l.course}</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{l.title}</h1>
      <div className="mt-6">{l.body ? <RichText text={l.body} /> : <p>Notes for this lesson will be added soon.</p>}</div>
      {resources.length > 0 && (<>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">Files and links</h2>
        <ul className="mt-3 grid gap-2">{resources.map((r) => (
          <li key={r.id}><a href={r.file_url} target="_blank" rel="noreferrer" className="inline-block rounded-xl border border-line bg-white px-4 py-2 text-ink hover:border-ember">{r.kind === "link" ? "Open link: " : "Open file: "}{r.title}</a></li>))}
        </ul></>)}
      {enrolled && user?.role === "student" && (
        <form action={toggleProgress} className="mt-10">
          <input type="hidden" name="lesson_id" value={l.id} />
          <button name="done" value={isDone ? "0" : "1"} className={`btn ${isDone ? "" : "btn-primary"}`}>{isDone ? "Done. Mark as not done" : "Mark as complete"}</button>
        </form>)}
    </div>
  );
}
