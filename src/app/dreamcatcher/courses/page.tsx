import Link from "next/link";
import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getCourses, inr } from "@/lib/data";
export const metadata = { title: "All Courses | Dreamcatcher Academy" };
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
              <div className="aspect-video overflow-hidden rounded-lg bg-mist" aria-hidden>
                {c.thumbnail /* eslint-disable-next-line @next/next/no-img-element */ && <img src={c.thumbnail} alt="" className="h-full w-full object-cover" />}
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
