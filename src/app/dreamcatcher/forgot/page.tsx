import Link from "next/link";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { ForgotForm } from "@/components/auth-forms";
export const metadata = { title: "Forgot password | imhoq", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  if (!dbReady()) return <AccountsSoon />;
  const back = from === "crm" ? ["/crm/login", "Back to CRM login"] : from === "client" ? ["/client/login", "Back to client login"] : ["/dreamcatcher/login", "Back to student login"];
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Forgot password</h1>
      <p className="mt-3">Enter the email of your imhoq account (student, client or team). We will send you a link to set a new password.</p>
      <ForgotForm />
      <p className="mt-6 text-sm"><Link href={back[0]} className="underline">{back[1]}</Link></p>
    </div>
  );
}
