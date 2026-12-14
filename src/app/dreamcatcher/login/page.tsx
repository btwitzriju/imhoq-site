import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { LoginForm } from "@/components/auth-forms";
export const metadata = { title: "Student Login | Dreamcatcher Academy" };
export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const { reset } = await searchParams;
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Student Login</h1>
      <LoginForm reset={reset === "1"} />
    </div>
  );
}
