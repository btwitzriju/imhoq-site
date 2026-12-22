import type { ReactNode } from "react";
import Link from "next/link";

// Hero band for inner pages, in the website's peach/orange colours.
// The small related icons are real links: clicking one opens that page.
export type HeroLink = { label: string; href: string; icon: string; external?: boolean };

const ICONS: Record<string, ReactNode> = {
  services: <><circle cx="32" cy="32" r="9" /><path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M49 15l-6 6M21 43l-6 6" /></>,
  blog: <><rect x="12" y="8" width="40" height="48" rx="4" /><path d="M20 22h24M20 32h24M20 42h14" /></>,
  courses: <><path d="M4 24L32 10l28 14-28 14z" /><path d="M16 31v12c0 4 7 8 16 8s16-4 16-8V31" /><path d="M60 24v16" /></>,
  portfolio: <><rect x="8" y="10" width="22" height="18" rx="3" /><rect x="34" y="10" width="22" height="18" rx="3" /><rect x="8" y="34" width="22" height="20" rx="3" /><rect x="34" y="34" width="22" height="20" rx="3" /></>,
  contact: <><rect x="6" y="14" width="52" height="36" rx="4" /><path d="M6 18l26 20 26-20" /></>,
  about: <><circle cx="32" cy="22" r="10" /><path d="M12 56c2-12 10-18 20-18s18 6 20 18" /></>,
  website: <><rect x="6" y="10" width="52" height="44" rx="4" /><path d="M6 22h52M14 16h.01M22 16h.01" /></>,
  software: <><path d="M22 18L8 32l14 14M42 18l14 14-14 14M37 12l-10 40" /></>,
  marketing: <><path d="M10 54h44" /><path d="M16 54V38M30 54V28M44 54V18" /><path d="M14 30l14-10 10 6 12-14" /></>,
  digital: <><path d="M52 32a20 20 0 1 1-6-14" /><path d="M52 8v12H40" /></>,
  ai: <><path d="M32 6l5 16 16 5-16 5-5 16-5-16-16-5 16-5z" /><path d="M52 44l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></>,
  video: <><rect x="6" y="14" width="52" height="36" rx="6" /><path d="M27 24l14 8-14 8z" /></>,
  book: <><path d="M14 8h36a4 4 0 0 1 4 4v44H18a4 4 0 0 1-4-4z" /><path d="M14 48a4 4 0 0 1 4-4h36" /></>,
  certificate: <><rect x="8" y="10" width="48" height="34" rx="4" /><circle cx="32" cy="27" r="7" /><path d="M27 33l-3 13 8-5 8 5-3-13" /></>,
  pen: <><path d="M44 8l12 12L24 52l-14 4 4-14z" /><path d="M38 14l12 12" /></>,
  chat: <><path d="M10 12h44a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H28L14 58V48h-4a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" /><path d="M18 28h28M18 38h18" /></>,
  mail: <><rect x="6" y="14" width="52" height="36" rx="4" /><path d="M6 18l26 20 26-20" /></>,
  target: <><circle cx="32" cy="32" r="24" /><circle cx="32" cy="32" r="14" /><circle cx="32" cy="32" r="4" /></>,
};

function Chip({ link }: { link: HeroLink }) {
  const inner = (
    <>
      <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-ember" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">{ICONS[link.icon] ?? ICONS.services}</svg>
      <span>{link.label}</span>
    </>
  );
  const cls = "inline-flex items-center gap-2 rounded-full border border-line bg-white/85 px-4 py-2 text-sm font-semibold text-ink shadow-sm transition-colors hover:border-ember hover:bg-white hover:text-ember";
  return link.external
    ? <a href={link.href} className={cls} target="_blank" rel="noreferrer">{inner}</a>
    : <Link href={link.href} className={cls}>{inner}</Link>;
}

export function PageHero({ title, caption, links, photo }: { title: string; caption: string; links: HeroLink[]; photo?: ReactNode }) {
  const dot = caption.indexOf(". ");
  const captionMain = dot > 0 ? caption.slice(0, dot + 1) : caption;
  const captionAccent = dot > 0 ? caption.slice(dot + 2) : "";
  return (
    <section className="relative overflow-hidden border-b border-line" style={{ background: "linear-gradient(100deg,#fff1e3 0%,#fde3c9 55%,#fbc693 100%)" }}>
      <style>{`@keyframes heroTextIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.hero-text-in{animation:heroTextIn .7s ease both}.hero-text-in-late{animation:heroTextIn .7s ease .15s both}@media (prefers-reduced-motion:reduce){.hero-text-in,.hero-text-in-late{animation:none}}`}</style>
      <svg aria-hidden="true" className="pointer-events-none absolute -right-20 top-1/2 h-[440px] w-[440px] -translate-y-1/2 text-ink opacity-10" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="100" cy="100" r="90" /><circle cx="100" cy="100" r="66" /><circle cx="100" cy="100" r="42" /><circle cx="100" cy="100" r="18" />
        <path d="M100 10v180M10 100h180M36 36l128 128M164 36L36 164" />
      </svg>
      <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:flex-row md:items-center md:justify-between md:py-16">
        <div>
          <h1 className="hero-text-in font-display text-4xl font-bold tracking-tight text-ink md:text-5xl">{title}</h1>
          <p className="hero-text-in-late mt-4 max-w-2xl font-display text-2xl font-bold leading-snug tracking-tight text-ink md:text-[2rem]">{captionMain}{captionAccent && <> <span className="text-ember">{captionAccent}</span></>}</p>
          <nav aria-label={`${title} quick links`} className="mt-7 flex flex-wrap gap-2.5">
            {links.map((l) => <Chip key={l.href + l.label} link={l} />)}
          </nav>
        </div>
        {photo && <div className="shrink-0">{photo}</div>}
      </div>
    </section>
  );
}
