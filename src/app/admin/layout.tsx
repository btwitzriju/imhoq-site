import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

const tabs: [string, string][] = [
  ["Dashboard", "/admin"], ["CRM", "/admin/crm"], ["Site settings", "/admin/settings"], ["Courses", "/admin/courses"], ["Students", "/admin/students"], ["Clients", "/admin/clients"], ["Certificates", "/admin/certificates"],
  ["Page text", "/admin/pages"], ["Services", "/admin/services"], ["Portfolio", "/admin/portfolio"], ["Testimonials", "/admin/testimonials"], ["Book a session", "/admin/sessions"], ["Blog", "/admin/blog"],
];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <nav aria-label="Admin" className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-6 py-2 text-sm">
          {tabs.map(([label, href]) => <Link key={href} href={href} className="whitespace-nowrap rounded-full px-3 py-1.5 font-semibold text-ink hover:bg-mist">{label}</Link>)}
        </div>
      </nav>
      {children}
    </>
  );
}
