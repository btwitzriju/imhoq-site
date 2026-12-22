import type { ReactNode } from "react";
import { getSettings, wa } from "@/lib/settings";

const ICONS: Record<string, ReactNode> = {
  services: <><circle cx="32" cy="32" r="9" /><path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M49 15l-6 6M21 43l-6 6" /></>,
  blog: <><rect x="12" y="8" width="40" height="48" rx="4" /><path d="M20 22h24M20 32h24M20 42h14" /></>,
  courses: <><path d="M4 24L32 10l28 14-28 14z" /><path d="M16 31v12c0 4 7 8 16 8s16-4 16-8V31" /><path d="M60 24v16" /></>,
  portfolio: <><rect x="8" y="10" width="22" height="18" rx="3" /><rect x="34" y="10" width="22" height="18" rx="3" /><rect x="8" y="34" width="22" height="20" rx="3" /><rect x="34" y="34" width="22" height="20" rx="3" /></>,
  contact: <><rect x="6" y="14" width="52" height="36" rx="4" /><path d="M6 18l26 20 26-20" /></>,
  policy: <><path d="M32 6l20 8v16c0 14-9 24-20 28C21 54 12 44 12 30V14z" /><path d="M23 32l7 7 12-14" /></>,
  about: <><circle cx="32" cy="22" r="10" /><path d="M12 56c2-12 10-18 20-18s18 6 20 18" /></>,
  pay: <><circle cx="32" cy="32" r="24" /><path d="M22 22h20M22 30h20M26 22c10 0 12 14 0 14l12 12" /></>,
};

// A banner at the top of each inner page: warm gradient, dreamcatcher web rings and a page icon.
export function PageHead({ title, children, icon = "services", heroImage }: { title: string; children?: ReactNode; icon?: string; heroImage?: string }) {
  if (heroImage) {
    return (
      <section className="mx-auto max-w-6xl px-6 pt-8 md:pt-10">
        <h1 className="sr-only">{title}</h1>
        {children && <p className="sr-only">{children}</p>}
        <div className="hero-banner relative aspect-video overflow-hidden rounded-3xl shadow-xl ring-1 ring-black/10 md:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroImage} alt={`${title} — ImHoq`} className="hero-banner-img absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="hero-banner-shine pointer-events-none absolute inset-0" />
          <div aria-hidden="true" className="hero-banner-glow pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full" />
        </div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden border-b border-line" style={{ background: "linear-gradient(100deg,#f3f4f6 0%,#e7f0ec 60%,#dcebe3 100%)" }}>
      <svg aria-hidden="true" className="pointer-events-none absolute -right-20 top-1/2 h-[440px] w-[440px] -translate-y-1/2 text-ink opacity-10" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="100" cy="100" r="90" /><circle cx="100" cy="100" r="66" /><circle cx="100" cy="100" r="42" /><circle cx="100" cy="100" r="18" />
        <path d="M100 10v180M10 100h180M36 36l128 128M164 36L36 164" />
      </svg>
      <div className="fade-up relative mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-14 md:py-20">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink md:text-5xl">{title}</h1>
          {children && <p className="mt-4 max-w-2xl text-lg">{children}</p>}
        </div>
        <svg aria-hidden="true" className="hidden h-28 w-28 shrink-0 text-main md:block" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{ICONS[icon] ?? ICONS.services}</svg>
      </div>
    </section>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center">{children}</div>;
}
export const wrap = "mx-auto max-w-6xl px-6 section";

export async function AccountsSoon() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Sign-in opens soon</h1>
      <p className="mt-4">Online sign-in is being set up. To join a course, work with us or ask a question, please call {s.phone} or message on WhatsApp.</p>
      <a href={wa(s, "Hi, I would like to know about the courses")} className="btn btn-primary mt-6 inline-block">Message on WhatsApp</a>
    </div>
  );
}
