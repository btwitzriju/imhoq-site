import Link from "next/link";
import { Empty, wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getPosts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Blog",
  description: "The imhoq blog: practical articles on digital marketing, websites, software, AI tools and online learning for businesses and students.",
  path: "/blog",
});
export const dynamic = "force-dynamic";
export default async function Blog() {
  const posts = await getPosts();
  return (
    <>
      <PageHero title="Blog" caption="Ideas that grow your business." links={[
        { label: "All Posts", href: "/blog", icon: "blog" },
        { label: "Courses", href: "/dreamcatcher/courses", icon: "courses" },
        { label: "Services", href: "/services", icon: "services" },
        { label: "Contact", href: "/contact", icon: "contact" },
      ]} />
      <div className={wrap}>
        {posts.length ? (
          <div className="grid gap-6 md:grid-cols-3">{posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-white hover:border-ember">
              {p.cover /* eslint-disable-next-line @next/next/no-img-element */ && <img src={p.cover} alt={p.title} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />}
              <div className="p-6">
                <h2 className="font-display text-xl font-semibold text-ink group-hover:text-ember">{p.title}</h2>
                {p.publishedAt && <p className="mt-1 text-sm">{p.publishedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>}
                <p className="mt-2">{p.excerpt}</p>
              </div>
            </Link>))}
          </div>
        ) : <Empty><p className="font-semibold text-ink">No posts yet</p><p className="mt-2">New posts will appear here soon.</p></Empty>}
      </div>
    </>
  );
}
