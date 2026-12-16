import { query } from "@/lib/db";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Row = { filename: string; mime_type: string; data: Buffer; is_public: number; uploaded_by: number | null };

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  let f: Row | undefined;
  try {
    f = (await query<Row>("SELECT filename, mime_type, data, is_public, uploaded_by FROM files WHERE id = ?", [id]))[0];
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!f) return new Response("Not found", { status: 404 });
  if (!f.is_public) {
    // Private files: admin, the person who uploaded it, or a student enrolled in the course that uses it.
    const u = await currentUser();
    const ok = u && (u.role === "admin" || f.uploaded_by === u.id);
    if (!ok) {
      let allowed = false;
      try {
        const r = await query<{ x: number }>(
          "SELECT 1 AS x FROM resources r JOIN lessons l ON l.id = r.lesson_id LEFT JOIN enrollments e ON e.course_id = l.course_id AND e.user_id = ? AND e.status = 'active' WHERE r.file_url = ? AND (e.id IS NOT NULL OR l.is_free_preview = 1) LIMIT 1",
          [u?.id ?? -1, `/files/${id}`]
        );
        allowed = r.length > 0;
        if (!allowed && u) {
          const c = await query<{ x: number }>("SELECT 1 AS x FROM client_files WHERE file_url = ? AND user_id = ? LIMIT 1", [`/files/${id}`, u.id]);
          allowed = c.length > 0;
        }
      } catch { /* not allowed */ }
      if (!allowed) return new Response("Not found", { status: 404 });
    }
  }
  const safeName = f.filename.replace(/[^\w.\-]+/g, "_");
  return new Response(f.data as unknown as BodyInit, {
    headers: {
      "Content-Type": f.mime_type,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": f.is_public ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
