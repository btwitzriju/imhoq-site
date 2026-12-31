import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { ENTITIES } from "@/lib/entities";
import { EntityForm } from "@/components/entity-form";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  return { title: `${ENTITIES[entity]?.title ?? "Admin"} | Admin | imhoq` };
}

export default async function EntityEdit({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: Promise<{ err?: string }> }) {
  await requireAdmin();
  const { entity, id } = await params;
  const q = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent) notFound();
  const row = id === "new" ? null : (await query<Record<string, unknown>>(`SELECT * FROM ${ent.table} WHERE id = ?`, [Number(id) || 0]))[0];
  if (id !== "new" && !row) notFound();
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href={`/admin/${ent.key}`} className="text-sm hover:text-ink">Back to {ent.title}</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{row ? `Edit ${ent.singular}` : `Add ${ent.singular}`}</h1>
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Not saved: {q.err}</p>}
      <EntityForm entity={entity} row={row ?? null} />
    </div>
  );
}
