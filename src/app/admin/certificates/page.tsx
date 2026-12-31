import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { decideCertificate } from "@/lib/admin-student-actions";
export const metadata = { title: "Certificates | Admin | imhoq" };
export const dynamic = "force-dynamic";

type C = { id: number; certificate_no: string | null; student_name: string; course_title: string; status: string; requested_at: string; email: string; student_no: string | null };
export default async function Certificates({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const q = await searchParams;
  await requireAdmin();
  const rows = await query<C>("SELECT c.id, c.certificate_no, c.student_name, c.course_title, c.status, c.requested_at, u.email, u.student_no FROM certificates c JOIN users u ON u.id = c.user_id ORDER BY (c.status = 'pending') DESC, c.id DESC LIMIT 200");
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Certificates{rows.some((c) => c.status === "pending") ? ` (${rows.filter((c) => c.status === "pending").length} waiting)` : ""}</h1>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Not saved: {q.err}</p>}
      <p className="mt-2">Students ask for a certificate after the course length is over. Check the name, then approve. The unique number is made when you approve.</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-line text-ink"><th className="py-2">Student</th><th>Course</th><th>Asked on</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.id} className="border-b border-line align-top">
            <td className="py-2">{c.student_name}<br /><span className="text-xs">{c.student_no} · {c.email}</span></td>
            <td>{c.course_title}</td><td>{new Date(c.requested_at).toLocaleDateString("en-IN")}</td>
            <td>{c.status}{c.certificate_no && <><br /><a href={`/verify/${c.certificate_no}`} className="underline">{c.certificate_no}</a></>}</td>
            <td>{c.status === "pending" && (
              <form action={decideCertificate} className="flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={c.id} />
                <input name="student_name" defaultValue={c.student_name} aria-label="Name on the certificate" className="rounded border border-line px-2 py-1" />
                <button name="decision" value="approve" className="btn !px-3 !py-1 text-xs">Approve</button>
                <button name="decision" value="reject" className="btn !px-3 !py-1 text-xs">Reject</button></form>)}</td>
          </tr>))}
        </tbody></table>{!rows.length && <p className="mt-3">No certificate requests yet. Students ask from their account after the course length is over — requests will appear here for approval.</p>}</div>
    </div>
  );
}
