import type { Metadata, Viewport } from "next";
import { requireCrm, messagesUnread, type CrmAccess } from "@/lib/crm-access";
import { query } from "@/lib/db";
import { num } from "@/lib/crm";
import { CrmNav } from "@/components/crm-nav";
import { CrmServiceWorker } from "@/components/crm-pwa";

export const metadata: Metadata = {
  title: "CRM | imhoq",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/crm-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/crm-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/crm-apple-180.png?v=2", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "imhoq CRM", statusBarStyle: "default" },
  other: {
    "apple-touch-startup-image": "/icons/splash-1170x2532.png?v=2",
  },
};
export const viewport: Viewport = { themeColor: "#0a1f5c" };

async function badgeCounts(access: CrmAccess) {
  const one = async (sql: string) => { try { return num((await query<{ v: number }>(sql))[0]?.v); } catch { return 0; } };
  const [followDue, teamOverdue, unread] = await Promise.all([
    one("SELECT (SELECT COUNT(*) FROM crm_followups WHERE status = 'pending' AND due_on <= CURDATE()) + (SELECT COUNT(*) FROM leads WHERE next_followup_on IS NOT NULL AND next_followup_on <= CURDATE() AND status NOT IN ('won','lost')) AS v"),
    one("SELECT COUNT(*) AS v FROM crm_team_tasks WHERE status IN ('todo','in_progress','blocked') AND due_on < CURDATE()"),
    messagesUnread(access), // message tables may not exist yet -> 0
  ]);
  return { followDue, teamOverdue, unread };
}

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const access = await requireCrm();
  const { followDue, teamOverdue, unread } = await badgeCounts(access);
  return (
    <div className="crm-scope flex">
      <CrmNav followDue={access.can("followups") || access.can("leads") ? followDue : 0} teamOverdue={access.isAdmin ? teamOverdue : 0} messagesUnread={unread} isAdmin={access.isAdmin} permissions={access.permissions} />
      <main className="crm-main mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
        {children}
      </main>
      <CrmServiceWorker />
    </div>
  );
}
