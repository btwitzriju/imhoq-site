import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/data";
import { RichText } from "@/components/rich-text";
import { wrap } from "@/components/ui";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug);
  return p ? { title: `${p.title} | ImHoq`, description: p.excerpt || undefined } : {};
}
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  return (
    <article className={`${wrap} max-w-3xl`}>
      <Link href="/blog" className="text-sm hover:text-ink">All posts</Link>
      <h1 className="mt-3 font-display text-4xl font-bold text-ink">{p.title}</h1>
      {p.publishedAt && <p className="mt-2 text-sm">{p.publishedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>}
      {p.cover /* eslint-disable-next-line @next/next/no-img-element */ && <img src={p.cover} alt="" className="mt-6 w-full rounded-2xl" />}
      <div className="mt-8"><RichText text={p.body} /></div>
    </article>
  );
}
