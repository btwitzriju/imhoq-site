import Link from "next/link";
import { PageHead, wrap } from "@/components/ui";
import { getCourses, inr } from "@/lib/data";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "All Courses | Dreamcatcher Academy" };
export const dynamic = "force-dynamic";
export default async function Courses() {
  const [courses, s] = await Promise.all([getCourses(), getSettings()]);
  return (
    <>
      <PageHead title="All Courses" icon="courses" heroImage={s.hero_courses_url}>Live online classes with practical projects.</PageHead>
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
