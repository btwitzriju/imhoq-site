import Link from "next/link";
import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getCourses, inr } from "@/lib/data";
import { ACADEMY_LOGO_PATH, pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "All Courses",
  absoluteTitle: "All Courses | Dreamcatcher Academy",
  description: "All Dreamcatcher Academy online courses by imhoq: website development, software development, AI video making, digital marketing and AI tools & automation, with live classes and practical projects.",
  path: "/dreamcatcher/courses",
  image: ACADEMY_LOGO_PATH,
  imageAlt: "Dreamcatcher Academy logo",
  siteName: "Dreamcatcher Academy",
});
export const dynamic = "force-dynamic";
export default async function Courses() {
  const courses = await getCourses();
  return (
    <>
      <PageHero title="Courses" caption="Learn skills. Build your future." links={courses.map((c) => ({
        label: c.title,
        href: `/dreamcatcher/courses/${c.slug}`,
        icon: ({ "website-development": "website", "software-development": "software", "ai-video-making": "video", "digital-marketing": "marketing", "ai-tools-automation": "ai" } as Record<string, string>)[c.slug] ?? "courses",
      }))} />
      <div className={wrap}>
        <div className="grid gap-6 md:grid-cols-3">
          {courses.map((c) => (
            <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="group rounded-2xl border border-line bg-white p-6 hover:border-ember">
              <div className="aspect-video overflow-hidden rounded-lg bg-mist">
                {c.thumbnail /* eslint-disable-next-line @next/next/no-img-element */ && <img src={c.thumbnail} alt={`${c.title} course`} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink group-hover:text-ember">{c.title}</h2>
              <p className="mt-2 text-sm">{c.summary}</p>
              <p className="mt-3 font-semibold text-ink">{c.priceInr > 0 ? inr(c.priceInr) : "Free"} <span className="font-normal">· {c.duration}</span></p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
