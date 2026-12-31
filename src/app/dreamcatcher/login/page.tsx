import { redirect } from "next/navigation";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth-forms";
export const metadata = { title: "Student Login | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string; next?: string }> }) {
  const { reset, next } = await searchParams;
  // Old CRM links pointed here; staff belong on the dedicated CRM login.
  if (next === "/admin/crm" || next?.startsWith("/admin/crm/") || next?.startsWith("/admin/crm?"))
    redirect(`/crm/login?next=${encodeURIComponent(next)}`);
  if (!dbReady()) return <AccountsSoon />;
  const user = await currentUser();
  if (user?.role === "student") redirect("/dreamcatcher/account");
  // Only return to a page inside the academy after login.
  const back = next && (next === "/dreamcatcher" || next.startsWith("/dreamcatcher/")) ? next : undefined;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Student Login</h1>
      <p className="mt-3">For Dreamcatcher Academy students. Log in to see your courses, classes and certificates.</p>
      <LoginForm reset={reset === "1"} next={back} />
    </div>
  );
}
