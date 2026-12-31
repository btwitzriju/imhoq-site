import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { PAGE_SLUGS } from "@/lib/pages";
export const metadata = { title: "Page text | Admin | imhoq" };
export const dynamic = "force-dynamic";

export default async function Pages() {
  await requireAdmin();
  const rows = await query<{ slug: string }>("SELECT slug FROM policy_pages");
  const edited = new Set(rows.map((r) => r.slug));
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">Page text</h1>
      <p className="mt-2">Edit the About Me page and the policy pages. Home page questions, How it works and other short texts are in Site settings.</p>
      <ul className="mt-6 grid gap-2">{PAGE_SLUGS.map(([slug, title]) => (
        <li key={slug} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
          <span><b className="text-ink">{title}</b> <span className="text-sm">{edited.has(slug) ? "(edited)" : "(built-in text)"}</span></span>
          <Link href={`/admin/pages/${slug}`} className="btn !px-4 !py-1.5 text-sm">Edit</Link>
        </li>))}
      </ul>
    </div>
  );
}
