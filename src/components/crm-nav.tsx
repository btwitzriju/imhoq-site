"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutCrm } from "@/lib/actions";

// Lucide-style inline icons (stroke, 24 viewBox) — no extra dependency.
const paths: Record<string, string> = {
  dashboard: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  leads: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  customers: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6",
  students: "M22 10 12 5 2 10l10 5 10-5zM6 12.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.5M22 10v6",
  team: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  quotations: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6",
  invoices: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1zM8 7h8M8 11h8M8 15h5",
  payments: "M2 8.5A2.5 2.5 0 0 1 4.5 6h15A2.5 2.5 0 0 1 22 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 15.5zM2 10h20",
  projects: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  renewals: "M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6",
  followups: "M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.5 2.9.7a2 2 0 0 1 1.6 2z",
  reports: "M3 3v18h18M8 17V9M13 17V5M18 17v-7",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z",
  more: "M4 6h16M4 12h16M4 18h16",
  plus: "M12 5v14M5 12h14",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  messages: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

export type CrmTab = { label: string; href: string; icon: string; badge?: number; perm?: string; adminOnly?: boolean };
export const CRM_TABS: CrmTab[] = [
  { label: "Dashboard", href: "/admin/crm", icon: "dashboard" },
  { label: "Leads", href: "/admin/crm/leads", icon: "leads", perm: "leads" },
  { label: "Customers", href: "/admin/crm/customers", icon: "customers", perm: "customers" },
  { label: "Students", href: "/admin/students", icon: "students", adminOnly: true },
  { label: "Team", href: "/admin/crm/team", icon: "team", adminOnly: true },
  { label: "Quotations", href: "/admin/crm/quotations", icon: "quotations", perm: "quotations" },
  { label: "Invoices", href: "/admin/crm/invoices", icon: "invoices", perm: "invoices" },
  { label: "Payments", href: "/admin/crm/payments", icon: "payments", perm: "invoices" },
  { label: "Projects", href: "/admin/crm/projects", icon: "projects", perm: "projects" },
  { label: "Renewals", href: "/admin/crm/renewals", icon: "renewals", perm: "renewals" },
  { label: "Follow-ups", href: "/admin/crm/followups", icon: "followups", perm: "followups" },
  { label: "Messages", href: "/admin/crm/messages", icon: "messages" },
  { label: "Reports", href: "/admin/crm/reports", icon: "reports", perm: "reports" },
  { label: "Settings", href: "/admin/crm/settings", icon: "settings", adminOnly: true },
];

export function CrmNav({ followDue = 0, teamOverdue = 0, messagesUnread = 0, isAdmin = true, permissions = [] }: { followDue?: number; teamOverdue?: number; messagesUnread?: number; isAdmin?: boolean; permissions?: string[] }) {
  const pathname = usePathname() ?? "";
  const [moreOpen, setMoreOpen] = useState(false);
  const tabs = CRM_TABS.filter((t) => isAdmin || (!t.adminOnly && (!t.perm || permissions.includes(t.perm)))).map((t) => ({
    ...t,
    badge: t.label === "Follow-ups" ? followDue : t.label === "Team" ? teamOverdue : t.label === "Messages" ? messagesUnread : 0,
  }));
  const isActive = (href: string) =>
    href === "/admin/crm" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const main = tabs.slice(0, 4);
  const rest = tabs.slice(4);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="crm-sidebar sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-[#0a1f5c] text-white md:flex">
        <div className="px-5 pb-2 pt-6">
          <span className="inline-block rounded-xl bg-white p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/imhoq-logo.svg" alt="imhoq Digital Services" className="h-9 w-auto" /></span>
          <div className="mt-0.5 text-xs font-semibold text-white/50">CRM · imhoq.com</div>
        </div>
        <nav aria-label="CRM" className="mt-4 flex-1 space-y-1 overflow-y-auto px-3">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive(t.href) ? "bg-white/15 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon name={t.icon} />
              <span className="flex-1">{t.label}</span>
              {t.badge > 0 && (
                <span className="rounded-full bg-[#e11423] px-2 py-0.5 text-[11px] font-extrabold text-white">{t.badge}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="p-4">
          {(isAdmin || permissions.includes("leads")) && (
            <Link href="/admin/crm/leads" className="flex items-center justify-center gap-2 rounded-xl bg-[#0066cc] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0052a3]">
              <Icon name="plus" size={18} /> Add lead
            </Link>
          )}
          {isAdmin && <Link href="/admin" className="mt-3 block text-center text-xs font-semibold text-white/50 hover:text-white">← Website admin</Link>}
          <form action={logoutCrm} className="mt-3">
            <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">
              <Icon name="logout" size={18} /> Log out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav aria-label="CRM" className="crm-bottomnav fixed inset-x-0 bottom-0 z-40 border-t border-(--crm-border) bg-(--crm-surface) md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {moreOpen && (
          <div className="grid grid-cols-4 gap-1 border-b border-(--crm-border) p-3">
            {rest.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                onClick={() => setMoreOpen(false)}
                className={`relative flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold ${isActive(t.href) ? "bg-(--crm-soft) text-(--crm-accent)" : "text-(--crm-dim)"}`}
              >
                <Icon name={t.icon} size={22} />
                {t.label}
                {t.badge > 0 && <span className="absolute right-2 top-1 rounded-full bg-[#e11423] px-1.5 text-[10px] font-extrabold text-white">{t.badge}</span>}
              </Link>
            ))}
            {isAdmin && (
              <Link href="/admin" className="flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold text-(--crm-dim)">
                <Icon name="dashboard" size={22} /> Admin
              </Link>
            )}
            <form action={logoutCrm}>
              <button className="flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold text-(--crm-danger)">
                <Icon name="logout" size={22} /> Log out
              </button>
            </form>
          </div>
        )}
        <div className="grid grid-cols-5">
          {main.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              onClick={() => setMoreOpen(false)}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive(t.href) && !moreOpen ? "text-(--crm-accent)" : "text-(--crm-dim)"}`}
            >
              <Icon name={t.icon} size={22} />
              {t.label}
              {t.badge > 0 && <span className="absolute right-2 top-1 rounded-full bg-[#e11423] px-1.5 text-[10px] font-extrabold text-white">{t.badge}</span>}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${moreOpen || rest.some((t) => isActive(t.href)) ? "text-(--crm-accent)" : "text-(--crm-dim)"}`}
          >
            <Icon name="more" size={22} />
            More
            {(followDue > 0 || teamOverdue > 0 || messagesUnread > 0) && (
              <span className="absolute right-[22%] top-1 h-2 w-2 rounded-full bg-[#e11423]" aria-label="items due" />
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
