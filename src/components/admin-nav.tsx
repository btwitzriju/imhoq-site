"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutCrm } from "@/lib/actions";

// Every href is a real route: certificates/clients/students/pages/settings are
// static sections; courses/services/portfolio/testimonials/sessions/blog are
// the [entity] lists (see ENTITIES in src/lib/entities.ts).
const tabs: [string, string][] = [
  ["Dashboard", "/admin"], ["CRM", "/admin/crm"],
  ["Courses", "/admin/courses"], ["Students", "/admin/students"],
  ["Certificates", "/admin/certificates"], ["Clients", "/admin/clients"],
  ["Services", "/admin/services"], ["Portfolio", "/admin/portfolio"],
  ["Testimonials", "/admin/testimonials"], ["Book a session", "/admin/sessions"],
  ["Blog", "/admin/blog"], ["Page text", "/admin/pages"],
  ["Site settings", "/admin/settings"],
];

export function AdminNav() {
  const pathname = usePathname() ?? "";
  // The CRM has its own sidebar / bottom nav shell.
  if (pathname === "/admin/crm" || pathname.startsWith("/admin/crm/")) return null;
  const isActive = (href: string) =>
    href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  return (
    <nav aria-label="Admin" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-6 py-2 text-sm">
        {tabs.map(([label, href]) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 font-semibold ${isActive(href) ? "bg-[#0a1f5c] text-white" : "text-ink hover:bg-mist"}`}
          >
            {label}
          </Link>
        ))}
        <span className="ml-auto flex shrink-0 items-center gap-1 pl-3">
          <Link href="/" className="whitespace-nowrap rounded-full px-3 py-1.5 font-semibold text-[#0066cc] hover:bg-mist">
            View site
          </Link>
          {/* Admin login is the CRM login, so log out lands on /crm/login. */}
          <form action={logoutCrm}>
            <button className="whitespace-nowrap rounded-full px-3 py-1.5 font-semibold text-[#e11423] hover:bg-mist">
              Log out
            </button>
          </form>
        </span>
      </div>
    </nav>
  );
}
