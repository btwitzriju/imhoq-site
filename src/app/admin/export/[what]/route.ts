import { query } from "@/lib/db";
import { currentUser } from "@/lib/auth";
export const dynamic = "force-dynamic";

const SETS: Record<string, { sql: string; cols: string[] }> = {
  leads: { sql: "SELECT id, name, email, phone, source, interest, message, status, notes, created_at FROM leads ORDER BY id DESC", cols: ["id", "name", "email", "phone", "source", "interest", "message", "status", "notes", "created_at"] },
  payments: { sql: "SELECT id, kind, item_title, amount_inr, payer_name, payer_phone, payer_email, utr, status, created_at, reviewed_at FROM payment_submissions ORDER BY id DESC", cols: ["id", "kind", "item_title", "amount_inr", "payer_name", "payer_phone", "payer_email", "utr", "status", "created_at", "reviewed_at"] },
  students: { sql: "SELECT id, student_no, full_name, email, phone, role, created_at FROM users ORDER BY id DESC", cols: ["id", "student_no", "full_name", "email", "phone", "role", "created_at"] },
};
// Cells that start with = + - @ could run as a formula in Excel, so they get a leading quote.
const cell = (v: unknown) => {
  let s = v instanceof Date ? v.toISOString().replace("T", " ").slice(0, 19) : v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(_req: Request, { params }: { params: Promise<{ what: string }> }) {
  const u = await currentUser();
  if (!u || u.role !== "admin") return new Response("Not found", { status: 404 });
  const set = SETS[(await params).what];
  if (!set) return new Response("Not found", { status: 404 });
  const rows = await query<Record<string, unknown>>(set.sql);
  const csv = "\uFEFF" + [set.cols.map(cell).join(","), ...rows.map((r) => set.cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${(await params).what}.csv"`, "Cache-Control": "no-store" } });
}
