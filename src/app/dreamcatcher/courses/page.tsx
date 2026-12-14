import Link from "next/link";
import { PageHead, wrap } from "@/components/ui";
import { courses } from "@/lib/site";
export const metadata = { title: "All Courses | Dreamcatcher Academy" };
export default function Courses() {
  return (
    <>
      <PageHead title="All Courses" icon="courses">Live online classes with practical projects.</PageHead>
      <div className={wrap}>
        <div className="grid gap-6 md:grid-cols-3">
          {courses.map((c) => (
            <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="group rounded-2xl border border-line bg-white p-6 hover:border-ember">
              <div className="aspect-video rounded-lg bg-mist" aria-hidden />
              <h2 className="mt-4 font-display text-xl font-semibold text-ink group-hover:text-ember">{c.title}</h2>
              <p className="mt-2 text-sm">{c.summary}</p>
              <p className="mt-3 font-semibold text-ink">₹{c.priceInr.toLocaleString("en-IN")} <span className="font-normal">· {c.duration}</span></p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
