import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser, panelFor } from "@/lib/auth";
import { query } from "@/lib/db";
import { fmtDateTime } from "@/lib/learn";
export const metadata = { title: "My course | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Course = { id: number; title: string; summary: string | null };
export default async function Learn({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect(`/dreamcatcher/login?next=${encodeURIComponent(`/dreamcatcher/learn/${slug}`)}`);
  if (user.role === "client" || user.role === "team") redirect(panelFor(user.role)); // admin may preview lessons
  const course = (await query<Course>("SELECT id, title, summary FROM courses WHERE slug = ?", [slug]))[0];
  if (!course) notFound();
  const enrolled = user.role === "admin" || (await query<{ id: number }>("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'active'", [user.id, course.id])).length > 0;
  if (!enrolled) redirect(`/dreamcatcher/courses/${slug}`);
  const [priv, classes, modules, lessons, done] = await Promise.all([
    query<{ group_link: string | null; live_class_link: string | null }>("SELECT group_link, live_class_link FROM course_private WHERE course_id = ?", [course.id]),
    query<{ title: string; starts_at: Date; join_link: string | null; note: string | null }>("SELECT title, starts_at, join_link, note FROM class_sessions WHERE course_id = ? AND starts_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 HOUR) ORDER BY starts_at LIMIT 20", [course.id]),
    query<{ id: number; title: string }>("SELECT id, title FROM modules WHERE course_id = ? ORDER BY sort_order, id", [course.id]),
    query<{ id: number; module_id: number; title: string; duration_minutes: number | null; is_free_preview: number }>("SELECT id, module_id, title, duration_minutes, is_free_preview FROM lessons WHERE course_id = ? ORDER BY sort_order, id", [course.id]),
    query<{ lesson_id: number }>("SELECT lesson_id FROM lesson_progress WHERE user_id = ?", [user.id]),
  ]);
  const doneSet = new Set(done.map((d) => d.lesson_id));
  const p = priv[0];
  const total = lessons.length, count = lessons.filter((l) => doneSet.has(l.id)).length;
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link href={user.role === "admin" ? "/admin/crm" : "/dreamcatcher/account"} className="text-sm hover:text-ink">{user.role === "admin" ? "Back to CRM (admin preview)" : "Back to my account"}</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{course.title}</h1>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress"><div className="h-full bg-ember" style={{ width: `${pct}%` }} /></div>
      <p className="mt-1 text-sm">{total ? `${count} of ${total} lessons done (${pct}%)` : "Lessons will be added soon."}</p>
      {(p?.group_link || p?.live_class_link) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {p.group_link && <a href={p.group_link} className="btn btn-primary">Join the student group</a>}
          {p.live_class_link && <a href={p.live_class_link} className="btn">Live class link</a>}
        </div>)}
      {classes.length > 0 && (<>
        <h2 className="mt-10 font-display text-2xl font-bold text-ink">Class schedule</h2>
        <ul className="mt-3 grid gap-2">{classes.map((c, i) => (
          <li key={i} className="rounded-xl border border-line bg-white p-4"><b className="text-ink">{c.title}</b><br />{fmtDateTime(c.starts_at)}
            {c.join_link && <> · <a href={c.join_link} className="underline">Join</a></>}{c.note && <><br /><span className="text-sm">{c.note}</span></>}</li>))}
        </ul></>)}
      <h2 className="mt-10 font-display text-2xl font-bold text-ink">Lessons</h2>
      <div className="mt-3 grid gap-5">{modules.map((m) => (
        <section key={m.id} className="rounded-2xl border border-line bg-white p-5">
          <h3 className="font-display text-xl font-semibold text-ink">{m.title}</h3>
          <ul className="mt-3 grid gap-2">{lessons.filter((l) => l.module_id === m.id).map((l) => (
            <li key={l.id}><Link href={`/dreamcatcher/learn/${slug}/${l.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 hover:border-ember">
              <span className="text-ink">{doneSet.has(l.id) ? "✓ " : ""}{l.title}</span>{l.duration_minutes ? <span className="text-sm">{l.duration_minutes} min</span> : null}</Link></li>))}
          </ul>
        </section>))}
      </div>
      {!modules.length && <p className="mt-3">Course material will appear here after the lessons are added.</p>}
      {modules.length > 0 && !lessons.length && <p className="mt-3">Lessons will appear here soon.</p>}
    </div>
  );
}
