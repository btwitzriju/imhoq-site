import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { currentUser } from "@/lib/auth";
export const metadata = { title: "Create a client account | imhoq", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Page() {
  if (!dbReady()) return <AccountsSoon />;
  const user = await currentUser();
  if (user?.role === "client") redirect("/client");
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Create a client account</h1>
      <p className="mt-3">See your imhoq project progress, invoices and files in one place.</p>
      <RegisterForm role="client" />
    </div>
  );
}
