import { LoginForm } from "@/components/auth-forms";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
export const metadata = { title: "Client Login | ImHoq" };
export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const { reset } = await searchParams;
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Client Login</h1>
      <p className="mt-3">For people who work with ImHoq on a website, software, marketing or AI project.</p>
      <LoginForm reset={reset === "1"} role="client" />
    </div>
  );
}
