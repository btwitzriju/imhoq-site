import Link from "next/link";
import { PageHead, Empty, wrap } from "@/components/ui";
import { getPosts } from "@/lib/data";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Blog | ImHoq" };
export const dynamic = "force-dynamic";
export default async function Blog() {
  const [posts, s] = await Promise.all([getPosts(), getSettings()]);
  return (
    <>
      <PageHead title="Blog" icon="blog" heroImage={s.hero_blog_url}>Tips and guides on web, software, marketing and AI.</PageHead>
      <div className={wrap}>
        {posts.length ? (
          <div className="grid gap-6 md:grid-cols-3">{posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-white hover:border-ember">
              {p.cover /* eslint-disable-next-line @next/next/no-img-element */ && <img src={p.cover} alt="" className="aspect-video w-full object-cover" />}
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
