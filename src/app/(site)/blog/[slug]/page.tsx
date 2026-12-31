import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/data";
import { RichText } from "@/components/rich-text";
import { wrap } from "@/components/ui";
import { AUTHOR, LOGO_PATH, SITE_URL, cleanText, jsonLd, pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug);
  if (!p) return pageMetadata({ title: "Post not found", description: "This imhoq blog post could not be found.", noIndex: true });
  return pageMetadata({
    title: p.title,
    description: p.excerpt || cleanText(p.body),
    path: `/blog/${p.slug}`,
    type: "article",
    ...(p.publishedAt ? { publishedTime: p.publishedAt.toISOString() } : {}),
    ...(p.cover ? { image: p.cover, imageAlt: p.title } : {}),
  });
}
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: cleanText(p.excerpt || p.body),
    ...(p.publishedAt ? { datePublished: p.publishedAt.toISOString() } : {}),
    author: { "@type": "Person", name: AUTHOR, url: `${SITE_URL}/about` },
    publisher: { "@type": "Organization", name: "imhoq", logo: { "@type": "ImageObject", url: `${SITE_URL}${LOGO_PATH}` } },
    image: p.cover || `${SITE_URL}${LOGO_PATH}`,
    mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
  };
  return (
    <article className={`${wrap} max-w-3xl`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <Link href="/blog" className="text-sm hover:text-ink">All posts</Link>
      <h1 className="mt-3 font-display text-4xl font-bold text-ink">{p.title}</h1>
      {p.publishedAt && <p className="mt-2 text-sm">{p.publishedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>}
      {p.cover /* eslint-disable-next-line @next/next/no-img-element */ && <img src={p.cover} alt={p.title} className="mt-6 w-full rounded-2xl" />}
      <div className="mt-8"><RichText text={p.body} /></div>
    </article>
  );
}
