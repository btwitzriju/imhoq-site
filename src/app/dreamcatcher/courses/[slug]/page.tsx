import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse, inr } from "@/lib/data";
import { currentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ACADEMY_LOGO_PATH, SITE_URL, cleanText, jsonLd, pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCourse((await params).slug);
  if (!c) return pageMetadata({ title: "Course not found", description: "This Dreamcatcher Academy course could not be found.", siteName: "Dreamcatcher Academy", noIndex: true });
  return pageMetadata({
    title: `${c.title} Course`,
    absoluteTitle: `${c.title} Course | Dreamcatcher Academy`,
    description: c.summary || c.description,
    path: `/dreamcatcher/courses/${c.slug}`,
    image: c.thumbnail || ACADEMY_LOGO_PATH,
    imageAlt: c.thumbnail ? `${c.title} course` : "Dreamcatcher Academy logo",
    siteName: "Dreamcatcher Academy",
  });
}
export default async function Course({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCourse(slug);
  if (!c) notFound();
  const user = await currentUser();
  const enrolled = !!(user && c.id && (await query<{ id: number }>("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'active'", [user.id, c.id]).catch(() => [])).length);
  const facts = ([["Duration", c.duration], ["Mode", c.mode], ["Language", c.language], ["Level", c.level], ["Class schedule", c.schedule], ["Batch starts", c.startsOn ?? ""], ["Seats", c.seats ? String(c.seats) : ""]] as [string, string][]).filter(([, v]) => v);
  const blocks: [string, string[]][] = [["What you will learn", c.learn], ["Requirements", c.requirements], ["Who this course is for", c.whoFor]];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: cleanText(c.description || c.summary, 500),
    url: `${SITE_URL}/dreamcatcher/courses/${c.slug}`,
    ...(c.thumbnail ? { image: c.thumbnail } : {}),
    ...(c.level ? { educationalLevel: c.level } : {}),
    provider: { "@type": "Organization", name: "Dreamcatcher Academy", url: `${SITE_URL}/dreamcatcher` },
    ...(c.mode || c.durationDays
      ? { hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", ...(c.durationDays ? { courseWorkload: `P${c.durationDays}D` } : {}) } }
      : {}),
    // Offer only when a real fee is set in the data (0 is shown as "Free" on
    // the page but may also mean "not set yet", so it is not published here).
    ...(c.priceInr > 0
      ? { offers: { "@type": "Offer", category: "Paid", price: c.priceInr, priceCurrency: "INR", url: `${SITE_URL}/pay/course/${c.slug}` } }
      : {}),
  };
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1.4fr_.6fr]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <div>
        <Link href="/dreamcatcher/courses" className="text-sm hover:text-ink">All courses</Link>
        {c.thumbnail /* eslint-disable-next-line @next/next/no-img-element */ && <img src={c.thumbnail} alt={`${c.title} course`} className="mt-4 w-full rounded-2xl" />}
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
        <p className="text-sm">Course fee</p><p className="font-display text-3xl text-ink">{c.priceInr > 0 ? inr(c.priceInr) : "Free"}</p>
        {enrolled ? <Link href={`/dreamcatcher/learn/${c.slug}`} className="btn btn-primary mt-6 w-full text-center">Open my course</Link> : <>
          <Link href={`/pay/course/${c.slug}`} className="btn btn-primary mt-6 w-full text-center">Enrol now (pay by UPI)</Link>
          <p className="mt-3 text-sm">Pay by UPI. Your enrolment is confirmed after we check the payment.</p></>}
      </aside>
    </div>
  );
}
