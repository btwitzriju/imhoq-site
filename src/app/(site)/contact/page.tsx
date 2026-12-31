import { wrap } from "@/components/ui";
import { PageHero } from "@/components/page-hero";
import { EnquiryForm } from "@/components/enquiry-form";
import { grievance } from "@/lib/site";
import { getSettings, wa } from "@/lib/settings";
import { dbReady } from "@/lib/flags";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Contact",
  description: "Contact imhoq in Jibantala, Canning, South 24 Parganas, West Bengal. Call or WhatsApp 7872592625, or email hello@imhoq.com for websites, software, digital marketing, AI services and Dreamcatcher Academy courses.",
  path: "/contact",
});
export default async function Contact() {
  const s = await getSettings();
  return (
    <>
      <PageHero title="Contact" caption="Let's build something great together." links={[
        { label: "WhatsApp", href: wa(s, "Hi, I found you on imhoq.com"), icon: "chat", external: true },
        { label: "Email", href: `mailto:${s.email}`, icon: "mail" },
        { label: "Courses", href: "/dreamcatcher/courses", icon: "courses" },
        { label: "Services", href: "/services", icon: "services" },
      ]} />
      <div className={`${wrap} grid gap-12 md:grid-cols-[1.2fr_.8fr]`}>
        {dbReady() ? <EnquiryForm /> : (
          <div className="h-fit rounded-2xl border border-line p-6">
            <p className="font-semibold text-ink">The online enquiry form opens soon.</p>
            <p className="mt-2">For now, please call {s.phone} or message on WhatsApp.</p>
          </div>
        )}
        <div className="grid content-start gap-4">
          <a className="btn btn-primary w-fit" href={wa(s, "Hi, I found you on imhoq.com")}>Message on WhatsApp</a>
          <a className="btn w-fit" href={s.facebook_url}>Facebook</a>
          <a className="btn w-fit" href={s.instagram_url}>Instagram</a>
          <div className="mt-4 rounded-2xl border border-line p-5 text-sm">
            <p className="font-semibold text-ink">{grievance.designation}</p>
            <p>{grievance.name}, {s.phone}, {s.email}</p>
            <p className="mt-1">Complaints are acknowledged within 48 hours and resolved within one month.</p>
          </div>
        </div>
      </div>
    </>
  );
}
