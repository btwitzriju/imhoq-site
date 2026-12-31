import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getProjects, getServices } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Portfolio",
  description: "Selected imhoq work: business websites, custom software, digital marketing campaigns, business digitalization, AI automation and AI-assisted video projects.",
  path: "/portfolio",
});
export const dynamic = "force-dynamic";
export default async function Portfolio() {
  const [portfolio, services] = await Promise.all([getProjects(), getServices()]);
  return (
    <>
      <PageHero title="Portfolio" caption="Work that speaks louder than words." links={[
        ...services.slice(0, 3).map((s) => ({
          label: ({ "website-development": "Website", "software-development": "Software", "digital-marketing": "Marketing" } as Record<string, string>)[s.slug] ?? s.title,
          href: `/services/${s.slug}`,
          icon: ({ "website-development": "website", "software-development": "software", "digital-marketing": "marketing" } as Record<string, string>)[s.slug] ?? "services",
        })),
        { label: "Contact", href: "/contact", icon: "contact" },
      ]} />
      <div className={wrap}>
        <ul className="mb-8 flex flex-wrap gap-2">{services.map((s) => <li key={s.slug} className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink">{s.title}</li>)}</ul>
        <div className="grid gap-6 md:grid-cols-3">
          {portfolio.map((p) => (
            <article key={p.slug} className="overflow-hidden rounded-2xl border border-line bg-white">
              {p.image /* eslint-disable-next-line @next/next/no-img-element */ && <img src={p.image} alt={`${p.title} project`} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />}
              <div className="p-6">
                <p className="text-sm font-semibold text-ember">{p.category}{p.kind === "live" ? " · Live project" : p.kind === "in_progress" ? " · In progress" : ""}</p>
                <h2 className="mt-2 font-display text-xl font-semibold text-ink">{p.title}</h2>
                <p className="mt-3">{p.summary}</p>
                <details className="mt-4">
                  <summary className="cursor-pointer font-semibold text-ink">See details</summary>
                  {p.problem && <><h3 className="mt-3 font-semibold text-ink">The problem</h3><p>{p.problem}</p></>}
                  {p.solution && <><h3 className="mt-3 font-semibold text-ink">What I did</h3><p>{p.solution}</p></>}
                  {p.tools.length > 0 && <><h3 className="mt-3 font-semibold text-ink">Tools</h3><p>{p.tools.join(", ")}</p></>}
                  {p.deliverables.length > 0 && <><h3 className="mt-3 font-semibold text-ink">What is included</h3>
                    <ul className="mt-1 grid gap-1">{p.deliverables.map((d) => <li key={d} className="border-l-2 border-ember pl-3">{d}</li>)}</ul></>}
                  {p.liveUrl && <a href={p.liveUrl} className="btn mt-4 !px-4 !py-1.5 text-sm" target="_blank" rel="noreferrer">Visit the project</a>}
                </details>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
