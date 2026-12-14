import Link from "next/link";
import { courses } from "@/lib/site";
export default function Academy() {
  return (
    <>
      <section className="bg-mist">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <h1 className="font-display text-4xl font-bold text-ink md:text-6xl">Learn Skills. Build Your Future.</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg">Practical online courses in web, software, AI and digital marketing, taught by Imdadul Hoque Riju.</p>
          <Link href="/dreamcatcher/courses" className="btn btn-primary mt-8">View All Courses</Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-3xl font-bold text-ink">Course categories</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {courses.map((c) => <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="rounded-2xl border border-line p-6 font-display text-xl text-ink hover:border-ember">{c.title}</Link>)}
        </div>
      </section>
    </>
  );
}
