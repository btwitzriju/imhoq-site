import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { courseEnd, fmtDate } from "@/lib/learn";
import { PrintButton } from "@/components/print-button";
export const metadata = { title: "Student ID card | Dreamcatcher Academy" };
export const dynamic = "force-dynamic";

export default async function IdCard() {
  const user = await currentUser();
  if (!user) redirect("/dreamcatcher/login");
  const s = await getSettings();
  const list = await query<{ title: string; duration_days: number | null; starts_on: Date | null; enrolled_at: Date }>("SELECT c.title, c.duration_days, c.starts_on, e.enrolled_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND e.status = 'active' ORDER BY e.enrolled_at DESC", [user.id]).catch(() => []);
  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <p className="no-print"><Link href="/dreamcatcher/account" className="text-sm hover:text-ink">Back to my account</Link></p>
      <div className="idcard mt-4">
        <div className="idcard-top">Dreamcatcher Academy<span>Student ID card</span></div>
        <div className="idcard-body">
          <div className="idcard-photo">{user.avatar_path /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={user.avatar_path} alt="" /> : <span>Photo</span>}</div>
          <div className="idcard-info">
            <b className="idcard-name">{user.full_name}</b>
            <span>ID: <b>{user.student_no ?? "-"}</b></span>
            <span>Phone: {user.phone ?? "-"}</span>
            {list.map((c, i) => { const end = courseEnd(c.enrolled_at, c.starts_on, c.duration_days); return <span key={i}>{c.title}{end ? ` (till ${fmtDate(end)})` : ""}</span>; })}
            {!list.length && <span>Not enrolled yet</span>}
          </div>
        </div>
        <div className="idcard-foot">{s.phone} · {s.email}</div>
      </div>
      <div className="no-print mt-6 grid gap-3">
        {!user.avatar_path && <p>Add your photo in <Link href="/dreamcatcher/account/profile" className="underline">Edit profile</Link>, then print again.</p>}
        <PrintButton />
      </div>
    </div>
  );
}
