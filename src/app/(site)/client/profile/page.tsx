import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { updateProfile } from "@/lib/student-actions";
export const metadata = { title: "My details | ImHoq" };
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
export default async function ClientProfile({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const q = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/client/login");
  return (
    <>
      <PageHead title="My details" icon="services">Keep your name and phone up to date.</PageHead>
      <div className={`${wrap} max-w-lg`}>
        <Link href="/client" className="text-sm hover:text-ink">Back to my area</Link>
        {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
        {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">{q.err}</p>}
        <form action={updateProfile} className="mt-6 grid gap-4">
          <input type="hidden" name="back" value="/client/profile" />
          <label className="text-sm font-semibold text-ink">Full name<input name="name" defaultValue={user.full_name} required className={input} /></label>
          <label className="text-sm font-semibold text-ink">Phone number<input name="phone" type="tel" defaultValue={user.phone ?? ""} required className={input} /></label>
          <p className="text-sm">Email: {user.email}. It cannot be changed here.</p>
          <div><button className="btn btn-primary">Save</button></div>
        </form>
      </div>
    </>
  );
}
