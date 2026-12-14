import Link from "next/link";
import { notFound } from "next/navigation";
import { courses } from "@/lib/site";
export function generateStaticParams() { return courses.map((c) => ({ slug: c.slug })); }
export default async function Course({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = courses.find((x) => x.slug === slug);
  if (!c) notFound();
  const facts = [["Duration", c.duration], ["Mode", c.mode], ["Language", c.language], ["Level", c.level], ["Class schedule", c.schedule]];
  const blocks: [string, string[]][] = [["What you will learn", c.learn], ["Requirements", c.requirements], ["Who this course is for", c.whoFor]];
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1.4fr_.6fr]">
      <div>
        <Link href="/dreamcatcher/courses" className="text-sm hover:text-ink">All courses</Link>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink">{c.title}</h1>
        <p className="mt-4 text-lg">{c.summary}</p>
        <p className="mt-3">{c.description}</p>
        <dl className="mt-8 grid gap-3 sm:grid-cols-3">
          {facts.map(([k, v]) => <div key={k} className="rounded-xl border border-line p-4"><dt className="font-semibold text-ink">{k}</dt><dd>{v}</dd></div>)}
        </dl>
        {blocks.map(([h, items]) => (
          <section key={h} className="mt-10"><h2 className="font-display text-2xl font-bold text-ink">{h}</h2>
            <ul className="mt-3 grid gap-2">{items.map((i) => <li key={i} className="border-l-2 border-ember pl-4">{i}</li>)}</ul></section>
        ))}
        <section className="mt-10"><h2 className="font-display text-2xl font-bold text-ink">Syllabus</h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5">{c.syllabus.map((m) => <li key={m}>{m}</li>)}</ol></section>
      </div>
      <aside className="h-fit rounded-2xl border border-line p-6">
        <p className="text-sm">Course fee</p><p className="font-display text-3xl text-ink">₹{c.priceInr.toLocaleString("en-IN")}</p>
        <Link href={`/pay/course/${c.slug}`} className="btn btn-primary mt-6 w-full text-center">Enrol now (pay by UPI)</Link>
        <p className="mt-3 text-sm">Pay by UPI. Your enrolment is confirmed after we check the payment.</p>
      </aside>
    </div>
  );
}
