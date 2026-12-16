import Link from "next/link";
import { getCourses, inr } from "@/lib/data";
import { getSettings } from "@/lib/settings";
export const dynamic = "force-dynamic";
export default async function Academy() {
  const [courses, s] = await Promise.all([getCourses(), getSettings()]);
  return (
    <>
      <section className="bg-mist">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <h1 className="font-display text-4xl font-bold text-ink md:text-6xl">{s.academy_tagline}</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg">Practical online courses in web, software, AI and digital marketing, taught by Imdadul Hoque Riju.</p>
          <Link href="/dreamcatcher/courses" className="btn btn-primary mt-8">View All Courses</Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-3xl font-bold text-ink">Our courses</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {courses.map((c) => (
            <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="rounded-2xl border border-line bg-white p-6 hover:border-ember">
              <p className="font-display text-xl text-ink">{c.title}</p>
              <p className="mt-1 text-sm">{c.duration} · {inr(c.priceInr)}</p>
            </Link>))}
        </div>
      </section>
    </>
  );
}
