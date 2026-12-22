import { PageHead, wrap } from "@/components/ui";
import { EnquiryForm } from "@/components/enquiry-form";
import { grievance } from "@/lib/site";
import { getSettings, wa } from "@/lib/settings";
import { dbReady } from "@/lib/flags";
export const metadata = { title: "Contact | ImHoq" };
export default async function Contact() {
  const s = await getSettings();
  return (
    <>
      <PageHead title="Contact" icon="contact" heroImage={s.hero_contact_url}>Tell me what you need and I will reply with a plan and a price.</PageHead>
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
