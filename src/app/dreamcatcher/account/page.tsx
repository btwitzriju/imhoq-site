import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { requestCertificate } from "@/lib/student-actions";
import { query } from "@/lib/db";
import { courseEnd, fmtDate, fmtDateTime } from "@/lib/learn";
export const metadata = { title: "My account | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type En = { id: number; slug: string; title: string; duration_days: number | null; starts_on: Date | null; enrolled_at: Date; total: number; done: number };
type Cert = { course_id: number; certificate_no: string | null; status: string };
type Cls = { title: string; starts_at: Date; join_link: string | null; note: string | null; course: string };

export default async function Account({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const q = await searchParams;
  const user = await requireStudent(); // client -> client area, admin/team -> CRM
  const [mine, certs, classes] = await Promise.all([
    query<En>("SELECT c.id, c.slug, c.title, c.duration_days, c.starts_on, e.enrolled_at, (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total, (SELECT COUNT(*) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ? AND l.course_id = c.id) AS done FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND e.status = 'active' ORDER BY e.enrolled_at DESC", [user.id, user.id]).catch(() => [] as En[]),
    query<Cert>("SELECT course_id, certificate_no, status FROM certificates WHERE user_id = ?", [user.id]).catch(() => [] as Cert[]),
    query<Cls>("SELECT s.title, s.starts_at, s.join_link, s.note, c.title AS course FROM class_sessions s JOIN courses c ON c.id = s.course_id JOIN enrollments e ON e.course_id = c.id AND e.user_id = ? AND e.status = 'active' WHERE s.starts_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 HOUR) ORDER BY s.starts_at LIMIT 10", [user.id]).catch(() => [] as Cls[]),
  ]);
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      {q.saved && <p role="status" className="mb-4 rounded-lg border border-green-600 p-3 text-green-800">Done.</p>}
      {q.err && <p role="alert" className="mb-4 rounded-lg border border-red-600 p-3 text-red-800">{q.err}</p>}
      <div className="flex flex-wrap items-center gap-5">
        <div className="h-24 w-20 overflow-hidden rounded-lg border border-line bg-mist">
          {user.avatar_path /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={user.avatar_path} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Hello, {user.full_name}</h1>
          <p>Student ID: <b className="text-ink">{user.student_no ?? "-"}</b> · {user.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/dreamcatcher/account/profile" className="btn !px-4 !py-1.5 text-sm">Edit profile and photo</Link>
            <Link href="/dreamcatcher/id-card" className="btn !px-4 !py-1.5 text-sm">My ID card</Link>
          </div>
        </div>
      </div>

      <h2 className="mt-12 font-display text-2xl font-bold text-ink">My courses</h2>
      {mine.length ? (
        <div className="mt-4 grid gap-4">{mine.map((c) => {
          const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
          const end = courseEnd(c.enrolled_at, c.starts_on, c.duration_days);
          const ended = !end || end.getTime() <= Date.now();
          const cert = certs.find((x) => x.course_id === c.id);
          return (
            <div key={c.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-xl font-semibold text-ink">{c.title}</h3>
                <Link href={`/dreamcatcher/learn/${c.slug}`} className="btn btn-primary !px-4 !py-1.5 text-sm">Open course</Link>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.title} progress`}><div className="h-full bg-ember" style={{ width: `${pct}%` }} /></div>
              <p className="mt-1 text-sm">{c.total ? `${c.done} of ${c.total} lessons done (${pct}%)` : "Lessons will appear here soon."}{end && ` · Course ends about ${fmtDate(end)}`}</p>
              <div className="mt-3 text-sm"><span className="font-semibold text-ink">Certificate: </span>
                {cert?.status === "approved" && cert.certificate_no ? <Link href={`/verify/${cert.certificate_no}`} className="underline">View and print your certificate ({cert.certificate_no})</Link>
                  : cert?.status === "pending" ? <span>Certificate requested. Waiting for approval.</span>
                  : ended ? <form action={requestCertificate}><input type="hidden" name="course_id" value={c.id} /><button className="btn !px-4 !py-1.5 text-sm">{cert?.status === "rejected" ? "Ask for the certificate again" : "Request certificate"}</button></form>
                  : <span>The certificate can be requested when the course length is over.</span>}
              </div>
            </div>);
        })}</div>
      ) : (
        <div className="mt-4 rounded-2xl border border-line bg-white p-6 text-center">
          <p>You are not enrolled in a course yet. When you join a course, your lessons, class schedule and certificate will appear here.</p>
          <Link href="/dreamcatcher/courses" className="btn btn-primary mt-4">Browse courses</Link>
        </div>
      )}

      {classes.length > 0 && (<>
        <h2 className="mt-12 font-display text-2xl font-bold text-ink">Upcoming classes</h2>
        <ul className="mt-4 grid gap-2">{classes.map((c, i) => (
          <li key={i} className="rounded-xl border border-line bg-white p-4">
            <b className="text-ink">{c.title}</b> · {c.course}<br />{fmtDateTime(c.starts_at)}
            {c.join_link && <> · <a href={c.join_link} className="underline">Join class</a></>}{c.note && <><br /><span className="text-sm">{c.note}</span></>}
          </li>))}
        </ul></>)}

      <form action={logout} className="mt-10"><button className="btn">Log out</button></form>
    </div>
  );
}
