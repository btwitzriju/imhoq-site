import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { ResetForm } from "@/components/auth-forms";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Set a new password</h1>
      {token ? <ResetForm token={token} /> : <p className="mt-4">This link is not valid. Please ask for a new one.</p>}
    </div>
  );
}
