import Image from "next/image";
import about from "../../../../public/images/imhoq-about.jpg";
import { PageHead, wrap } from "@/components/ui";
export const metadata = { title: "About Imdadul Hoque Riju | ImHoq" };
const h2 = "mt-8 border-b border-line pb-1 font-display text-2xl font-bold text-ink";
export default function About() {
  return (
    <>
    <PageHead title="About Me" icon="about">The person behind ImHoq and Dreamcatcher Academy.</PageHead>
    <div className={`${wrap} grid gap-12 md:grid-cols-[1fr_300px]`}>
      <article>
        <h2 className="border-b border-line pb-2 font-display text-3xl font-bold text-ink">Imdadul Hoque Riju</h2>
        <p className="mt-5"><b>Imdadul Hoque Riju</b>, professionally known as <b>ImHoq</b>, is a digital marketer, website developer, software developer and AI educator. He provides digital services to businesses and teaches technology skills online through Dreamcatcher Academy.</p>
        <h2 className={h2}>Work</h2><p className="mt-3">Riju designs and builds business websites and landing pages, develops custom software such as dashboards and workflow tools, and plans digital marketing campaigns. His work also covers business digitalization, which moves manual processes onto online tools, and AI automation for repetitive tasks. He also produces video using AI-assisted workflows.</p>
        <h2 className={h2}>Education and training</h2><p className="mt-3">Riju holds an M.Com degree and completed VFX training at Arena Animation. Alongside this, he has extensive hands-on experience in website development, software development, digital marketing and AI work.</p>
        <h2 className={h2}>Dreamcatcher Academy</h2><p className="mt-3">Dreamcatcher Academy is the education brand he runs, with the tagline “Learn Skills. Build Your Future.” It offers online courses in website development, software development, AI video making, digital marketing, and AI tools and automation, aimed at people who want practical, future-ready skills.</p>
        <h2 className={h2}>Contact</h2><p className="mt-3">Enquiries about services and courses can be made through the contact details given on this website.</p>
      </article>
      <aside className="h-fit overflow-hidden rounded-2xl border border-line text-[15px] md:order-none order-first">
        <Image src={about} alt="Imdadul Hoque Riju working on a laptop" sizes="300px" className="aspect-[4/5] w-full object-cover object-[72%_20%]" />
        <h2 className="px-4 pt-3 text-center font-display text-xl font-semibold text-ink">Imdadul Hoque Riju</h2>
        <dl className="px-4 pb-4"><dt className="mt-2 font-semibold text-ink">Known as</dt><dd>ImHoq</dd><dt className="mt-2 font-semibold text-ink">Occupations</dt><dd>Digital marketer, website developer, software developer, AI educator</dd><dt className="mt-2 font-semibold text-ink">Education</dt><dd>M.Com</dd><dt className="mt-2 font-semibold text-ink">Training</dt><dd>VFX, Arena Animation</dd><dt className="mt-2 font-semibold text-ink">Brand</dt><dd>Dreamcatcher Academy</dd><dt className="mt-2 font-semibold text-ink">Website</dt><dd>imhoq.com</dd></dl>
      </aside>
    </div>
    </>
  );
}
