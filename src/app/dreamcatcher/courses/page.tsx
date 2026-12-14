import Link from "next/link";
import { courses } from "@/lib/site";
export const metadata = { title: "All Courses | Dreamcatcher Academy" };
export default function Courses() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="font-display text-4xl font-bold text-ink">All Courses</h1>
      <p className="mt-3 max-w-xl">Live online classes with practical projects.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {courses.map((c) => (
          <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="group rounded-2xl border border-line p-6 hover:border-ember">
            <div className="aspect-video rounded-lg bg-mist" aria-hidden />
            <h2 className="mt-4 font-display text-xl font-semibold text-ink group-hover:text-ember">{c.title}</h2>
            <p className="mt-2 text-sm">{c.summary}</p>
            <p className="mt-3 font-semibold text-ink">₹{c.priceInr.toLocaleString("en-IN")} <span className="font-normal">· {c.duration}</span></p>
          </Link>
        ))}
      </div>
    </div>
  );
}
