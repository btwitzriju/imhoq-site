import Link from "next/link";
import { nav, site, waLink } from "@/lib/site";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-2xl font-bold text-ink">ImHoq</Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] xl:flex">
          {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-ink">{label}</Link>)}
          <Link href="/dreamcatcher/login" className="btn !py-2 !px-5 text-sm">Student Login</Link>
        </nav>
        <details className="relative xl:hidden">
          <summary className="cursor-pointer list-none rounded-full border-2 border-ink px-4 py-2 text-sm font-semibold text-ink">Menu</summary>
          <div className="absolute right-0 mt-3 grid w-64 gap-1 rounded-xl border border-line bg-white p-3 shadow-lg">
            {nav.map(([label, href]) => <Link key={href} href={href} className="rounded-lg px-3 py-2 hover:bg-mist">{label}</Link>)}
            <Link href="/dreamcatcher/login" className="rounded-lg px-3 py-2 font-semibold text-ink hover:bg-mist">Student Login</Link>
          </div>
        </details>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink text-[#c4c9dc]">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-bold text-white">ImHoq</p>
          <p className="mt-3 max-w-xs">Digital solutions for businesses, and future-ready skills through Dreamcatcher Academy.</p>
        </div>
        <div className="grid gap-2">
          {nav.map(([label, href]) => <Link key={href} href={href} className="hover:text-white">{label}</Link>)}
        </div>
        <div className="grid content-start gap-2">
          <a href={site.facebook} className="hover:text-white">Facebook</a>
          <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          <Link href="/refund-policy" className="hover:text-white">Refund Policy</Link>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm">© 2026 ImHoq. All rights reserved.</p>
    </footer>
  );
}

export function WhatsAppFloat() {
  return (
    <a href={waLink("Hi, I found you on imhoq.com")} aria-label="Chat on WhatsApp"
       className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lg hover:scale-105">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9.5L5 21.500V18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/></svg>
    </a>
  );
}
