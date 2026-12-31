import about from "../../../../public/images/imhoq-about.jpg";
import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { getSettings } from "@/lib/settings";
import { BrandImage } from "@/components/brand-image";
import { RichText } from "@/components/rich-text";
import { ABOUT_DEFAULT, getPageOverride } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "About Imdadul Hoque Riju",
  description: "About Imdadul Hoque Riju, founder of imhoq and Dreamcatcher Academy: digital marketer, website developer, software developer and AI educator based in Jibantala, Canning, West Bengal.",
  path: "/about",
});
const h2 = "mt-8 border-b border-line pb-1 font-display text-2xl font-bold text-ink";
export default async function About() {
  const s = await getSettings();
  const body = (await getPageOverride("about"))?.body || ABOUT_DEFAULT;
  return (
    <>
    <PageHero title="About" caption="The person behind the pixels." photo={<BrandImage src={s.about_photo_url} fallback={about} alt="Imdadul Hoque Riju" sizes="176px" className="h-36 w-36 rounded-full border-4 border-white object-cover object-[72%_20%] shadow-lg md:h-44 md:w-44" />} links={[
      { label: "Services", href: "/services", icon: "services" },
      { label: "Portfolio", href: "/portfolio", icon: "portfolio" },
      { label: "Courses", href: "/dreamcatcher/courses", icon: "courses" },
      { label: "Contact", href: "/contact", icon: "contact" },
    ]} />
    <div className={`${wrap} grid gap-12 md:grid-cols-[1fr_300px]`}>
      <article>
        <h2 className="border-b border-line pb-2 font-display text-3xl font-bold text-ink">Imdadul Hoque Riju</h2>
        <div className="mt-5"><RichText text={body} headingClass={h2} /></div>
      </article>
      <aside className="h-fit overflow-hidden rounded-2xl border border-line text-[15px] md:order-none order-first">
        <BrandImage src={s.about_photo_url} fallback={about} alt="Imdadul Hoque Riju working on a laptop" sizes="300px" className="aspect-[4/5] w-full object-cover object-[72%_20%]" />
        <h2 className="px-4 pt-3 text-center font-display text-xl font-semibold text-ink">Imdadul Hoque Riju</h2>
        <dl className="px-4 pb-4"><dt className="mt-2 font-semibold text-ink">Known as</dt><dd>{s.about_known_as}</dd><dt className="mt-2 font-semibold text-ink">Occupations</dt><dd>{s.about_occupations}</dd><dt className="mt-2 font-semibold text-ink">Education</dt><dd>{s.about_education}</dd><dt className="mt-2 font-semibold text-ink">Training</dt><dd>{s.about_training}</dd><dt className="mt-2 font-semibold text-ink">Brand</dt><dd>Dreamcatcher Academy</dd><dt className="mt-2 font-semibold text-ink">Website</dt><dd>imhoq.com</dd></dl>
      </aside>
    </div>
    </>
  );
}
