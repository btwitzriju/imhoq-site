import Link from "next/link";
import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getServices } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Services",
  description: "imhoq services: website design and development, custom software, digital marketing, business digitalization, AI automation and AI video production for businesses in West Bengal and online.",
  path: "/services",
});
export const dynamic = "force-dynamic";
export default async function Services() {
  const services = await getServices();
  return (
    <>
      <PageHero title="Services" caption="Everything your business needs to grow online." links={services.map((s) => ({
        label: ({ "website-development": "Website", "software-development": "Software", "digital-marketing": "Marketing", "business-digitalization": "Digitalization", "ai-automation": "AI Automation", "ai-video-production": "AI Video" } as Record<string, string>)[s.slug] ?? s.title,
        href: `/services/${s.slug}`,
        icon: ({ "website-development": "website", "software-development": "software", "digital-marketing": "marketing", "business-digitalization": "digital", "ai-automation": "ai", "ai-video-production": "video" } as Record<string, string>)[s.slug] ?? "services",
      }))} />
      <div className={`${wrap} grid md:grid-cols-2 md:gap-x-12`}>
        {services.map((s) => (
          <Link key={s.slug} href={`/services/${s.slug}`} className="group border-b border-line py-7">
            <h2 className="font-display text-xl font-semibold text-ink group-hover:text-ember">{s.title}</h2>
            <p className="mt-2">{s.blurb}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
