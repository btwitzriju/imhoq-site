import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { RegisterForm } from "@/components/auth-forms";
export const metadata = { title: "Create your account | Dreamcatcher Academy" };
export default function Page() {
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Create your account</h1>
      <RegisterForm />
    </div>
  );
}
