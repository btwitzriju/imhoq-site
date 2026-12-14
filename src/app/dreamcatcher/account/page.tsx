import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { query } from "@/lib/db";
export const metadata = { title: "My account | Dreamcatcher Academy" };
export default async function Account() {
  const user = await currentUser();
  if (!user) redirect("/dreamcatcher/login");
  if (user.role === "client") redirect("/client");
  const mine = await query<{ title: string; slug: string }>("SELECT c.title, c.slug FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND e.status = 'active'", [user.id]).catch(() => []);
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Hello, {user.full_name}</h1>
      <dl className="mt-6 grid gap-3 rounded-2xl border border-line p-6 sm:grid-cols-2">
        <div><dt className="font-semibold text-ink">Student ID</dt><dd>{user.student_no ?? "-"}</dd></div>
        <div><dt className="font-semibold text-ink">Email</dt><dd>{user.email}</dd></div>
        <div><dt className="font-semibold text-ink">Phone</dt><dd>{user.phone ?? "-"}</dd></div>
      </dl>
      <h2 className="mt-10 font-display text-2xl font-bold text-ink">My courses</h2>
      {mine.length ? <ul className="mt-3 grid gap-2">{mine.map((c) => <li key={c.slug} className="rounded-xl border border-line p-4 text-ink">{c.title}</li>)}</ul>
        : <p className="mt-3">You are not enrolled in a course yet. <Link href="/dreamcatcher/courses" className="underline">See all courses</Link>.</p>}
      <p className="mt-4 text-sm">Course material, class schedule, ID card and certificate are added in the next step.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {user.role === "admin" && <Link href="/admin" className="btn btn-primary">Admin panel</Link>}
        <form action={logout}><button className="btn">Log out</button></form>
      </div>
    </div>
  );
}
