import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
export const metadata = { title: "Students | Admin | imhoq" };
export const dynamic = "force-dynamic";

type U = { id: number; email: string; full_name: string; phone: string | null; student_no: string | null; role: string; created_at: string };
export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q = "" } = await searchParams;
  const like = `%${q.trim().slice(0, 60)}%`;
  const rows = q.trim()
    ? await query<U>("SELECT id, email, full_name, phone, student_no, role, created_at FROM users WHERE email LIKE ? OR full_name LIKE ? OR phone LIKE ? OR student_no LIKE ? ORDER BY id DESC LIMIT 200", [like, like, like, like])
    : await query<U>("SELECT id, email, full_name, phone, student_no, role, created_at FROM users ORDER BY id DESC LIMIT 200");
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Students and accounts</h1>
      <form className="mt-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search name, email, phone or ID" className="w-full max-w-md rounded-lg border border-line bg-white px-4 py-2.5 text-ink" /><button className="btn">Search</button></form>
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
        <thead><tr className="border-b border-line text-ink"><th className="py-2">Name</th><th>Student ID</th><th>Email</th><th>Phone</th><th>Type</th><th></th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u.id} className="border-b border-line"><td className="py-2 font-semibold text-ink">{u.full_name}</td><td>{u.student_no ?? "-"}</td><td>{u.email}</td><td>{u.phone}</td><td>{u.role}</td>
            <td><Link href={`/admin/students/${u.id}`} className="btn !px-3 !py-1 text-xs">Open</Link></td></tr>))}
        </tbody></table>{!rows.length && <p className="mt-3">{q.trim() ? <>No accounts match “{q.trim()}”. <Link href="/admin/students" className="underline">Clear the search</Link> to see everyone.</> : "No accounts yet. Students appear here when they register for a course."}</p>}</div>
    </div>
  );
}
