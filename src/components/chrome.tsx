import Link from "next/link";
import logo from "../../public/images/imhoq-logo.png";
import { nav } from "@/lib/site";
import { getSettings, wa } from "@/lib/settings";
import { BrandImage } from "./brand-image";
import { currentUser } from "@/lib/auth";
import { MobileNav } from "./mobile-nav";
import { HeaderShell, WhatsAppFloatClient } from "./header-shell";

export async function Header() {
  const [user, s] = await Promise.all([currentUser(), getSettings()]);
  const [ctaLabel, ctaHref] = !user ? ["Client Login", "/client/login"] : user.role === "admin" ? ["Admin", "/admin"] : user.role === "client" ? ["My area", "/client"] : ["My account", "/dreamcatcher/account"];
  return (
    <HeaderShell>
      <div className="header-topbar bg-ember text-center text-[13px] font-semibold text-ink"><div className="py-1.5">
        <a href={`tel:${s.phone}`} aria-label={`Call ${s.phone}`} className="inline-flex items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
          {s.phone}
        </a>
      </div></div>
      <div className="header-bar mx-auto flex max-w-6xl items-center justify-between gap-4 px-6">
        <Link href="/" aria-label="Home"><BrandImage src={s.logo_url} fallback={logo} alt="ImHoq" priority className="header-logo" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-[15px] lg:flex">
          {nav.map(([label, href]) => <Link key={href} href={href} className="transition-colors duration-500 hover:text-main">{label}</Link>)}
          <Link href={ctaHref} className="btn !px-5 !py-2 text-sm">{ctaLabel}</Link>
        </nav>
        <MobileNav items={nav} ctaHref={ctaHref} ctaLabel={ctaLabel} />
      </div>
    </HeaderShell>
  );
}

export async function Footer() {
  const s = await getSettings();
  return (
    <footer className="bg-ink text-gray-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="inline-block rounded-xl bg-white p-2"><BrandImage src={s.logo_url} fallback={logo} alt="ImHoq" className="h-10 w-auto" /></span>
          <p className="mt-4 max-w-xs">{s.footer_about}</p>
        </div>
        <div className="grid content-start gap-2">
          <p className="font-semibold text-white">Explore</p>
          {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-white">{label}</Link>)}
        </div>
        <div className="grid content-start gap-2">
          <p className="font-semibold text-white">Contact</p>
          <a href={`tel:${s.phone}`} className="hover:text-white">{s.phone}</a>
          <a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a>
          <a href={wa(s, "Hi, I found you on imhoq.com")} className="hover:text-white">WhatsApp</a>
        </div>
        <div className="grid content-start gap-2">
          <p className="font-semibold text-white">Follow</p>
          <a href={s.facebook_url} className="hover:text-white">Facebook</a>
          {s.whatsapp_group_link && <a href={s.whatsapp_group_link} className="hover:text-white">WhatsApp group</a>}
          <p className="mt-3 font-semibold text-white">Policies</p>
          <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/refund-policy" className="hover:text-white">Refund Policy</Link>
          <Link href="/course-access" className="hover:text-white">Course Access</Link>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm">{s.footer_copyright}</p>
    </footer>
  );
}

export async function WhatsAppFloat() {
  const s = await getSettings();
  return <WhatsAppFloatClient href={wa(s, "Hi, I found you on imhoq.com")} />;
}
