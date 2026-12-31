import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
export const metadata = { title: "Clients | Admin | imhoq" };
export const dynamic = "force-dynamic";

export default async function Clients() {
  await requireAdmin();
  const rows = await query<{ id: number; full_name: string; email: string; phone: string | null; projects: number; files: number }>(
    "SELECT u.id, u.full_name, u.email, u.phone, (SELECT COUNT(*) FROM client_projects p WHERE p.user_id = u.id) AS projects, (SELECT COUNT(*) FROM client_files f WHERE f.user_id = u.id) AS files FROM users u WHERE u.role = 'client' ORDER BY u.id DESC LIMIT 200");
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Clients</h1>
      <p className="mt-2">Add projects, post updates and upload invoices for each client. A client sees them in their client area. To make a person a client: open them in <Link href="/admin/students" className="underline">Students</Link> and set the account type to client (clients can also register at /client/register).</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm">
        <thead><tr className="border-b border-line text-ink"><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Projects</th><th>Files</th><th></th></tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.id} className="border-b border-line"><td className="py-2 font-semibold text-ink">{c.full_name}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.projects}</td><td>{c.files}</td>
            <td><Link href={`/admin/clients/${c.id}`} className="btn !px-3 !py-1 text-xs">Open</Link></td></tr>))}
        </tbody></table>{!rows.length && <p className="mt-3">No clients yet. Open a person in <Link href="/admin/students" className="underline">Students</Link> and set the account type to client, or ask them to register at /client/register.</p>}</div>
    </div>
  );
}
