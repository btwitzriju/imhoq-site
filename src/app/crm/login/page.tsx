import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { currentUser } from "@/lib/auth";
export const metadata = { title: "CRM Login | imhoq", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Dedicated CRM login page: imhoq.com/crm/login
export default async function CrmLogin({ searchParams }: { searchParams: Promise<{ reset?: string; next?: string }> }) {
  const { reset, next } = await searchParams;
  const back = next && (next === "/admin/crm" || next.startsWith("/admin/crm/") || next.startsWith("/admin/crm?")) ? next : "/admin/crm";
  const user = await currentUser();
  if (user && (user.role === "admin" || user.role === "team")) redirect(back);
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0a1f5c] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/imhoq-logo.svg" alt="imhoq Digital Services" className="mx-auto h-14 w-auto" />
          <h1 className="mt-3 text-2xl font-extrabold text-[#0a1f5c]">imhoq CRM Login</h1>
          <p className="mt-1 text-sm text-slate-500">Admin ar team member-der jonno. Login 1 din mone thakbe.</p>
        </div>
        <LoginForm role="crm" reset={reset === "1"} next={back} />
      </div>
    </main>
  );
}
