import { redirect } from "next/navigation";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { currentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/auth-forms";
export const metadata = { title: "Create your account | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Page() {
  if (!dbReady()) return <AccountsSoon />;
  const user = await currentUser();
  if (user?.role === "student") redirect("/dreamcatcher/account");
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Create your student account</h1>
      <p className="mt-3">One free account for Dreamcatcher Academy courses, classes and certificates.</p>
      <RegisterForm />
    </div>
  );
}
