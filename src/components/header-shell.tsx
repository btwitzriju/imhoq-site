"use client";
import { useEffect, useState } from "react";

// Sticky header wrapper: shrinks (topbar hides, bar + logo get smaller) on scroll.
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header data-scrolled={scrolled} className="site-header sticky top-0 z-30 border-b border-line bg-white">
      {children}
    </header>
  );
}

// Fixed WhatsApp button; hides while the enquiry popup is open so it never covers it.
export function WhatsAppFloatClient({ href }: { href: string }) {
  const [popupOpen, setPopupOpen] = useState(false);
  useEffect(() => {
    const onPopup = (e: Event) => setPopupOpen(Boolean((e as CustomEvent).detail?.open));
    window.addEventListener("lead-popup", onPopup);
    return () => window.removeEventListener("lead-popup", onPopup);
  }, []);
  if (popupOpen) return null;
  return (
    <a href={href} aria-label="Chat on WhatsApp"
       className="wa-pulse fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-main text-white shadow-lg transition-transform duration-500 hover:scale-105">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9.5L5 21.500V18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /></svg>
    </a>
  );
}
