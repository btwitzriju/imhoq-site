import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";

// Team logins pass through here only to reach /admin/crm/**; every non-CRM
// admin page calls requireAdmin() itself, and CRM pages check permissions.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u || (u.role !== "admin" && u.role !== "team")) redirect("/dreamcatcher/login");
  return (
    <>
      {u.role === "admin" && <AdminNav />}
      {children}
    </>
  );
}
