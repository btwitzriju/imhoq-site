import { RegisterForm } from "@/components/auth-forms";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
export const metadata = { title: "Create a client account | ImHoq" };
export default function Page() {
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Create a client account</h1>
      <RegisterForm role="client" />
    </div>
  );
}
