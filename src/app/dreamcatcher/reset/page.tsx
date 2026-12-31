import Link from "next/link";
import { AccountsSoon } from "@/components/ui";
import { dbReady } from "@/lib/flags";
import { ResetForm } from "@/components/auth-forms";
export const metadata = { title: "Set a new password | imhoq", robots: { index: false, follow: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!dbReady()) return <AccountsSoon />;
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Set a new password</h1>
      {token ? <ResetForm token={token} /> : (
        <p className="mt-4">This link is not valid. <Link href="/dreamcatcher/forgot" className="underline">Ask for a new reset link</Link>.</p>
      )}
    </div>
  );
}
