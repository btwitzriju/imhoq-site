import Link from "next/link";
import portrait from "../../../public/images/imhoq-portrait.jpg";
import dcLogo from "../../../public/images/dreamcatcher-logo.png";
import { courseCategories } from "@/lib/site";
import { getServices, getCourses, getSessions, getProjects, getTestimonials, inr } from "@/lib/data";
import { getSettings, wa, pairs } from "@/lib/settings";
import { BrandImage } from "@/components/brand-image";
import { AUTHOR, DEFAULT_DESCRIPTION, FACEBOOK_URL, INSTAGRAM_URL, LOGO_PATH, SITE_URL, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "imhoq",
  absoluteTitle: "imhoq | Digital Marketer, Website & Software Developer and AI Educator",
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export default async function Home() {
  const s = await getSettings();
  const steps = pairs(s.how_steps), faqs = pairs(s.faq);
  const [services, courses, sessions, portfolio, testimonials] = await Promise.all([getServices(), getCourses(), getSessions(), getProjects(), getTestimonials()]);
  const phoneDigits = s.phone.replace(/\D/g, "");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["LocalBusiness", "ProfessionalService"],
        "@id": `${SITE_URL}/#business`,
        name: "imhoq",
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}${LOGO_PATH}`,
        image: `${SITE_URL}${LOGO_PATH}`,
        description: DEFAULT_DESCRIPTION,
        telephone: phoneDigits.length === 10 ? `+91${phoneDigits}` : s.phone,
        email: s.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: "Jibantala",
          addressLocality: "Canning",
          addressRegion: "West Bengal",
          addressCountry: "IN",
        },
        founder: { "@type": "Person", name: AUTHOR },
        sameAs: [s.facebook_url || FACEBOOK_URL, s.instagram_url || INSTAGRAM_URL],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "imhoq services",
          itemListElement: services.map((service) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: service.title, url: `${SITE_URL}/services/${service.slug}` },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "imhoq",
        url: `${SITE_URL}/`,
        inLanguage: "en-IN",
        publisher: { "@id": `${SITE_URL}/#business` },
      },
      // FAQ content below is rendered on this page from the faq setting.
      ...(faqs.some(([q, a]) => q && a)
        ? [{
            "@type": "FAQPage",
            mainEntity: faqs.filter(([q, a]) => q && a).map(([q, a]) => ({
              "@type": "Question",
              name: q,
              acceptedAnswer: { "@type": "Answer", text: a },
            })),
          }]
        : []),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <section className="bg-mist">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[1.15fr_.85fr] md:py-24">
          <div>
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-ink md:text-6xl">
              {s.home_headline}
            </h1>
            <p className="mt-6 max-w-xl text-lg">{s.home_subtext}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/services" className="btn btn-primary">Explore Services</Link>
              <Link href="/portfolio" className="btn">View Portfolio</Link>
              <Link href="/dreamcatcher" className="btn">Explore Dreamcatcher</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div aria-hidden className="absolute -right-4 top-4 h-full w-full rounded-t-full border-2 border-ember" />
            <BrandImage src={s.hero_photo_url} fallback={portrait} alt="Portrait of Imdadul Hoque Riju" priority sizes="(min-width:768px) 380px, 80vw"
              className="relative aspect-[4/5] w-full rounded-t-full object-cover object-top" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">What I can build for you</h2>
        <div className="mt-10 grid border-t border-line md:grid-cols-2 md:gap-x-12">
          {services.map((s) => (
            <Link key={s.slug} href={`/services/${s.slug}`} className="group border-b border-line py-6">
              <h3 className="font-display text-xl font-semibold text-ink group-hover:text-ember">{s.title}</h3>
              <p className="mt-2">{s.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
          <div>
            <h2 className="sr-only">Dreamcatcher Academy courses</h2>
            <BrandImage src={s.academy_logo_url} fallback={dcLogo} alt="Dreamcatcher Academy logo" className="w-full max-w-md" />
            <p className="mt-5 font-display text-2xl text-ink">{s.academy_tagline}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {courseCategories.map((c) => <li key={c} className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink">{c}</li>)}
            </ul>
            <Link href="/dreamcatcher/courses" className="btn btn-primary mt-8">View All Courses</Link>
          </div>
          <div className="grid gap-3">
            {courses.slice(0, 3).map((c) => (
              <Link key={c.slug} href={`/dreamcatcher/courses/${c.slug}`} className="rounded-2xl border border-line bg-white p-5 hover:border-ember">
                <h3 className="font-display text-xl font-semibold text-ink">{c.title}</h3>
                <p className="mt-1 text-sm">{c.duration} · {c.mode}</p>
                <p className="mt-2 font-semibold text-ink">{inr(c.priceInr)}</p>
              </Link>))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">Selected work</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {portfolio.slice(0, 3).map((p) => (
            <Link key={p.slug} href="/portfolio" className="rounded-2xl border border-line p-6 hover:border-ember">
              <p className="text-sm font-semibold text-ember">{p.category}</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-ink">{p.title}</h3>
              <p className="mt-2">{p.summary}</p>
            </Link>
          ))}
        </div>
        <Link href="/portfolio" className="btn mt-8">See all projects</Link>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">Book a session</h2>
        <p className="mt-3 max-w-xl">Not ready for a full project? Book a one-to-one session and get clear advice on your next step.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {sessions.map((s, i) => (
            <div key={s.title} className={`flex flex-col rounded-2xl border p-6 ${i === 1 ? "border-ember ring-2 ring-ember" : "border-line"}`}>
              <span className="w-fit rounded-full border border-line px-3 py-0.5 text-sm font-semibold text-ink">{s.duration}</span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink">{s.title}</h3>
              <p className="mt-3 font-display text-3xl font-bold text-ink">{s.priceInr != null ? <>{inr(s.priceInr)} <span className="font-sans text-sm font-normal">per session</span></> : "Ask for the price"}</p>
              <p className="mt-3">{s.description}</p>
              <ul className="my-5 grid flex-1 gap-2">{s.features.map((f) => <li key={f} className="border-l-2 border-ember pl-3">{f}</li>)}</ul>
              <Link href={`/pay/session/${s.slug}`} className={`btn text-center ${i === 1 ? "btn-primary" : ""}`}>Book {s.duration}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-mist">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="rounded-2xl border border-line bg-white p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ember font-bold text-ink">{i + 1}</span>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h3>
                <p className="mt-2">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">Questions people ask</h2>
        <div className="mt-8 grid gap-3">
          {faqs.map(([q, a]) => (
            <details key={q} className="rounded-xl border border-line bg-white p-5">
              <summary className="cursor-pointer font-semibold text-ink">{q}</summary>
              <p className="mt-3">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-display text-3xl font-bold text-ink md:text-4xl">What people say</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{testimonials.map((t) => (
            <figure key={t.id} className="rounded-2xl border border-line bg-white p-6">
              <blockquote>“{t.quote}”</blockquote>
              <figcaption className="mt-4 font-semibold text-ink">{t.name}{t.role && <span className="font-normal">, {t.role}</span>}</figcaption>
            </figure>))}
          </div>
        </section>)}

      <section className="bg-ink">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h2 className="font-display text-3xl font-bold text-white md:text-4xl">Tell me what you need</h2>
          <p className="mx-auto mt-4 max-w-md text-[#c4c9dc]">Send a message and I will reply with a plan and a price.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="btn btn-primary">Send an enquiry</Link>
            <a href={wa(s, "Hi, I would like to talk about a project")} className="btn btn-light">Message on WhatsApp</a>
          </div>
        </div>
      </section>
    </>
  );
}
