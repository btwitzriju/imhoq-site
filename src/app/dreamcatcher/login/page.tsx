import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { LoginForm } from "@/components/auth-forms";
export const metadata = { title: "Student Login | Dreamcatcher Academy" };
export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string; next?: string }> }) {
  const { reset, next } = await searchParams;
  const crm = next?.startsWith("/admin/crm");
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">{crm ? "imhoq CRM Login" : "Student Login"}</h1>
      {crm && <p className="mt-2 text-sm text-ink/70">Login korlei soja CRM khule jabe. Login 1 din mone thakbe, tarpor abar login korte hobe.</p>}
      <LoginForm reset={reset === "1"} next={crm ? next : undefined} />
    </div>
  );
}
