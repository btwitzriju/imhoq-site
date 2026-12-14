"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileNav({ items, ctaHref, ctaLabel }: { items: readonly (readonly [string, string])[]; ctaHref: string; ctaLabel: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="grid h-11 w-11 place-items-center rounded-xl border border-line text-ink">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav aria-label="Mobile menu" className="absolute left-0 right-0 top-full border-b border-line bg-white px-6 pb-5 shadow-lg">
          {items.map(([label, href]) => <Link key={href} href={href} className="block border-t border-line py-3 text-lg text-ink">{label}</Link>)}
          <Link href={ctaHref} className="btn btn-primary mt-3 block text-center">{ctaLabel}</Link>
        </nav>
      )}
    </div>
  );
}
