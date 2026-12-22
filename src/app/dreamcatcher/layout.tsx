import Link from "next/link";
import dcLogo from "../../../public/images/dreamcatcher-logo.png";
import { WhatsAppFloat } from "@/components/chrome";
import { MobileNav } from "@/components/mobile-nav";
import { HeaderShell } from "@/components/header-shell";
import { ChatWidget } from "@/components/chat-widget";
import { LeadPopup } from "@/components/lead-popup";
import { ScrollReveal } from "@/components/scroll-reveal";
import { currentUser } from "@/lib/auth";
import { aiReady, dbReady } from "@/lib/flags";
import { getSettings } from "@/lib/settings";
import { BrandImage } from "@/components/brand-image";

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const [user, s] = await Promise.all([currentUser(), getSettings()]);
  const items: [string, string][] = [["Courses", "/dreamcatcher/courses"], ...(user ? [] : [["Student Login", "/dreamcatcher/login"] as [string, string]]), ["← imhoq.com", "/"]];
  const [ctaLabel, ctaHref] = user ? ["My account", "/dreamcatcher/account"] : ["Register", "/dreamcatcher/register"];
  return (
    <>
      <HeaderShell>
        <div className="header-bar mx-auto flex max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/dreamcatcher" aria-label="Dreamcatcher Academy home"><BrandImage src={s.academy_logo_url} fallback={dcLogo} alt="Dreamcatcher" priority className="header-logo" /></Link>
          <nav aria-label="Academy" className="hidden items-center gap-6 text-[15px] lg:flex">
            {items.map(([label, href]) => <Link key={href} href={href} className="transition-colors duration-500 hover:text-main">{label}</Link>)}
            <Link href={ctaHref} className="btn btn-primary !px-5 !py-2 text-sm">{ctaLabel}</Link>
          </nav>
          <MobileNav items={items} ctaHref={ctaHref} ctaLabel={ctaLabel} />
        </div>
      </HeaderShell>
      <main>{children}</main><ScrollReveal />
      <footer className="bg-ink py-8 text-center text-sm text-gray-300">
        <p>Dreamcatcher Academy, by ImHoq. {s.academy_tagline}</p>
        <p className="mt-2"><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link> · <Link href="/course-access" className="hover:text-white">Course Access</Link> · <Link href="/terms" className="hover:text-white">Terms</Link> · <Link href="/dreamcatcher/certificate-sample" className="hover:text-white">Sample certificate</Link></p>
      </footer>
      <WhatsAppFloat />
      {aiReady() && s.chat_enabled === "true" && <ChatWidget />}
      {dbReady() && s.popup_enabled === "true" && <LeadPopup />}
    </>
  );
}
