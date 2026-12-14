import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { services } from "@/lib/site";
export function generateStaticParams() { return services.map((s) => ({ slug: s.slug })); }
export default async function Service({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  if (!s) notFound();
  const list = (items: string[]) => <ul className="mt-4 grid gap-3">{items.map((i) => <li key={i} className="border-l-2 border-ember pl-4 text-ink">{i}</li>)}</ul>;
  return (
    <>
      <PageHead title={s.title} icon="services">{s.blurb}</PageHead>
      <div className={`${wrap} grid gap-12 md:grid-cols-[1.2fr_.8fr]`}>
        <div className="grid gap-10">
          <p className="text-lg">{s.details}</p>
          <div><h2 className="font-display text-2xl font-bold text-ink">What is included</h2>{list(s.includes)}</div>
          <div><h2 className="font-display text-2xl font-bold text-ink">Who it is for</h2>{list(s.whoFor)}</div>
        </div>
        <aside className="h-fit rounded-2xl border border-line p-6">
          <h2 className="font-display text-xl font-bold text-ink">How we work</h2>
          <ol className="mt-4 grid list-decimal gap-2 pl-5"><li>You send an enquiry and we talk about your goal.</li><li>I share a plan and a price.</li><li>We build it together and I deliver on the agreed date.</li></ol>
          <Link href="/contact" className="btn btn-primary mt-6 w-full text-center">Enquire about this service</Link>
        </aside>
      </div>
    </>
  );
}
