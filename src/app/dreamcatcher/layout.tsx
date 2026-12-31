import Link from "next/link";
import dcLogo from "../../../public/images/dreamcatcher-logo.png";
import { WhatsAppFloat } from "@/components/chrome";
import { MobileNav } from "@/components/mobile-nav";
import { ChatWidget } from "@/components/chat-widget";
import { LeadPopup } from "@/components/lead-popup";
import { currentUser, panelFor } from "@/lib/auth";
import { aiReady, dbReady } from "@/lib/flags";
import { getSettings } from "@/lib/settings";
import { BrandImage } from "@/components/brand-image";

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const [user, s] = await Promise.all([currentUser(), getSettings()]);
  const items: [string, string][] = [["Courses", "/dreamcatcher/courses"], ...(user ? [] : [["Student Login", "/dreamcatcher/login"] as [string, string]]), ["← imhoq.com", "/"]];
  // Route by role: student account, client area, or CRM for admin/team.
  const ctaLabel = !user ? "Register" : user.role === "admin" || user.role === "team" ? "CRM" : user.role === "client" ? "My area" : "My account";
  const ctaHref = !user ? "/dreamcatcher/register" : panelFor(user.role);
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/dreamcatcher" aria-label="Dreamcatcher Academy home"><BrandImage src={s.academy_logo_url} fallback={dcLogo} alt="Dreamcatcher" priority className="h-10 w-auto" /></Link>
          <nav aria-label="Academy" className="hidden items-center gap-6 text-[15px] lg:flex">
            {items.map(([label, href]) => <Link key={href} href={href} className="hover:text-ember">{label}</Link>)}
            <Link href={ctaHref} className="btn btn-primary !px-5 !py-2 text-sm">{ctaLabel}</Link>
          </nav>
          <MobileNav items={items} ctaHref={ctaHref} ctaLabel={ctaLabel} />
        </div>
      </header>
      <main>{children}</main>
      <footer className="bg-ink py-8 text-center text-sm text-[#d3d6e6]">
        <p>Dreamcatcher Academy, by imhoq. {s.academy_tagline}</p>
        <p className="mt-2"><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link> · <Link href="/course-access" className="hover:text-white">Course Access</Link> · <Link href="/terms" className="hover:text-white">Terms</Link> · <Link href="/dreamcatcher/certificate-sample" className="hover:text-white">Sample certificate</Link></p>
      </footer>
      <WhatsAppFloat />
      {aiReady() && s.chat_enabled === "true" && <ChatWidget />}
      {dbReady() && s.popup_enabled === "true" && <LeadPopup title={s.popup_title} text={s.popup_text} />}
    </>
  );
}
