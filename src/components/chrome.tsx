import Link from "next/link";
import { nav } from "@/lib/site";
import { getSettings, wa } from "@/lib/settings";
import { currentUser, panelFor } from "@/lib/auth";
import { MobileNav } from "./mobile-nav";

export async function Header() {
  const [user, s] = await Promise.all([currentUser(), getSettings()]);
  // Admin/team land in the CRM (website admin is reachable from its sidebar);
  // students and clients go to their own area; guests get the client login
  // (student login is in the footer and under Courses).
  const ctaLabel = !user ? "Client Login" : user.role === "admin" || user.role === "team" ? "CRM" : user.role === "client" ? "My area" : "My account";
  const ctaHref = !user ? "/client/login" : panelFor(user.role);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="bg-ember py-1.5 text-center text-[13px] font-semibold text-white">
        <a href={`tel:${s.phone}`} aria-label={`Call ${s.phone}`} className="inline-flex items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
          {s.phone}
        </a>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-2.5">
        <Link href="/" aria-label="Home">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/imhoq-logo.svg" alt="imhoq Digital Services" className="h-12 w-auto" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-[15px] lg:flex">
          {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-ember">{label}</Link>)}
          <Link href={ctaHref} className="btn !px-5 !py-2 text-sm">{ctaLabel}</Link>
        </nav>
        <MobileNav items={nav} ctaHref={ctaHref} ctaLabel={ctaLabel} />
      </div>
    </header>
  );
}

export async function Footer() {
  const s = await getSettings();
  return (
    <footer className="bg-ink text-[#d3d6e6]">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div>
          <span className="inline-block rounded-xl bg-white p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/imhoq-logo.svg" alt="imhoq Digital Services" className="h-10 w-auto" /></span>
          <p className="mt-4 max-w-xs">{s.footer_about}</p>
        </div>
        <div className="grid content-start gap-2">
          <p className="font-semibold text-white">Explore</p>
          {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-white">{label}</Link>)}
          <Link href="/dreamcatcher/login" className="hover:text-white">Student Login</Link>
          <Link href="/client/login" className="hover:text-white">Client Login</Link>
        </div>
        <div className="grid content-start gap-2">
          <p className="font-semibold text-white">Contact</p>
          <a href={`tel:${s.phone}`} className="hover:text-white">{s.phone}</a>
          <a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a>
          <a href={wa(s, "Hi, I found you on imhoq.com")} className="hover:text-white">WhatsApp</a>
          <a href={s.facebook_url} className="hover:text-white">Facebook</a>
          <a href={s.instagram_url} className="hover:text-white">Instagram</a>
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
  return (
    <a href={wa(s, "Hi, I found you on imhoq.com")} aria-label="Chat on WhatsApp"
       className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lg hover:scale-105">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9.5L5 21.500V18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /></svg>
    </a>
  );
}
