import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { ENTITIES, publishedCol } from "@/lib/entities";
import { deleteEntity } from "@/lib/admin-crud";
import { ConfirmButton } from "@/components/confirm-button";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  return { title: `${ENTITIES[entity]?.title ?? "Admin"} | Admin | imhoq` };
}

export default async function EntityList({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireAdmin();
  const { entity } = await params;
  const q = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent) notFound();
  const pc = publishedCol(ent);
  const rows = await query<Record<string, unknown>>(`SELECT * FROM ${ent.table} ORDER BY ${ent.fields.some((f) => f.name === "sort_order") ? "sort_order, " : ""}id DESC LIMIT 300`);
  const show = (v: unknown) => { const s = v == null ? "" : String(v); return s.length > 70 ? s.slice(0, 70) + "..." : s; };
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">{ent.title}</h1>
        <Link href={`/admin/${ent.key}/new`} className="btn btn-primary">Add {ent.singular}</Link>
      </div>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.deleted && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Deleted.</p>}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-line text-ink"><th className="py-2">Name</th>{ent.listCols.map(([, l]) => <th key={l}>{l}</th>)}{pc && <th>On website</th>}<th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={String(r.id)} className="border-b border-line align-top">
              <td className="py-2 font-semibold text-ink">{show(r[ent.titleCol])}</td>
              {ent.listCols.map(([c]) => <td key={c}>{show(r[c])}</td>)}
              {pc && <td>{r[pc] ? "Yes" : "No"}</td>}
              <td className="flex gap-2 py-2">
                <Link href={`/admin/${ent.key}/${r.id}`} className="btn !px-3 !py-1 text-xs">Edit</Link>
                <form action={deleteEntity}><input type="hidden" name="entity" value={ent.key} /><input type="hidden" name="id" value={String(r.id)} />
                  <ConfirmButton message={`Delete this ${ent.singular}? This cannot be undone.`} className="btn !px-3 !py-1 text-xs">Delete</ConfirmButton></form>
              </td>
            </tr>))}
          </tbody>
        </table>
        {!rows.length && <p className="mt-4">Nothing here yet. <Link href={`/admin/${ent.key}/new`} className="underline">Add the first {ent.singular}</Link>.{ent.key !== "testimonials" && " If you want the starter text, open the Dashboard and press Load starter content."}</p>}
      </div>
    </div>
  );
}
