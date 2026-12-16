import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { ForgotForm } from "@/components/auth-forms";
export default function Page() {
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Forgot password</h1>
      <p className="mt-3">Enter your email. We will send you a link to set a new password.</p>
      <ForgotForm />
    </div>
  );
}
