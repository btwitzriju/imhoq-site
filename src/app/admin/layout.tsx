import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

// Admin + CRM are private: never index them (robots.txt also disallows /admin).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Team logins pass through here only to reach /admin/crm/**; every non-CRM
// admin page calls requireAdmin() itself, and CRM pages check permissions.
// The admin/team login is the CRM login, not the student login.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u || (u.role !== "admin" && u.role !== "team")) redirect("/crm/login");
  return (
    <>
      {u.role === "admin" && <AdminNav />}
      {children}
    </>
  );
}
