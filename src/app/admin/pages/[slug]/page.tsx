import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { notFound } from "next/navigation";
import { PAGE_SLUGS, defaultBody, defaultTitle, getPageOverride } from "@/lib/pages";
import { savePage, resetPage } from "@/lib/admin-pages";
import { ConfirmButton } from "@/components/confirm-button";
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-2.5 text-ink";
export default async function EditPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireAdmin();
  const { slug } = await params;
  const q = await searchParams;
  if (!PAGE_SLUGS.some(([s]) => s === slug)) notFound();
  const o = await getPageOverride(slug);
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/admin/pages" className="text-sm hover:text-ink">Back to Page text</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Edit: {defaultTitle(slug)}</h1>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">{q.err}</p>}
      <p className="mt-3">Leave a blank line between paragraphs. Start a line with <b>##</b> for a heading. Put <b>**word**</b> around a word to make it bold.{slug !== "about" && " Policy pages are legal text. Ask a lawyer or CA to check changes."}</p>
      <form action={savePage} className="mt-5 grid gap-4">
        <input type="hidden" name="slug" value={slug} />
        <label className="text-sm font-semibold text-ink">Page title<input name="title" defaultValue={o?.title ?? defaultTitle(slug)} required className={input} /></label>
        <label className="text-sm font-semibold text-ink">Text<textarea name="body" rows={22} defaultValue={o?.body ?? defaultBody(slug)} required className={input} /></label>
        <div className="flex flex-wrap gap-3"><button className="btn btn-primary">Save</button></div>
      </form>
      {o && <form action={resetPage} className="mt-6"><input type="hidden" name="slug" value={slug} /><ConfirmButton message="Go back to the built-in text? Your edits will be removed." className="btn">Go back to built-in text</ConfirmButton></form>}
    </div>
  );
}
