import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { updateProfile } from "@/lib/student-actions";
import { PhotoField } from "@/components/file-field";
export const metadata = { title: "Edit profile | Dreamcatcher Academy", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-3 text-ink";
export default async function Profile({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const q = await searchParams;
  const user = await requireStudent();
  return (
    <div className="mx-auto max-w-lg px-6 py-12">
      <Link href="/dreamcatcher/account" className="text-sm hover:text-ink">Back to my account</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Edit profile</h1>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">{q.err}</p>}
      <form action={updateProfile} className="mt-6 grid gap-4">
        <label className="text-sm font-semibold text-ink">Full name<input name="name" defaultValue={user.full_name} required autoComplete="name" className={input} /></label>
        <label className="text-sm font-semibold text-ink">Phone number<input name="phone" type="tel" defaultValue={user.phone ?? ""} required autoComplete="tel" inputMode="tel" className={input} /></label>
        <div><p className="text-sm font-semibold text-ink">Photo (up to 100 KB; big photos are made smaller for you)</p><div className="mt-2"><PhotoField name="photo" current={user.avatar_path ?? ""} /></div></div>
        <p className="text-sm">Your name is printed on your ID card and certificate, so please write it correctly. Email and student ID cannot be changed here.</p>
        <div><button className="btn btn-primary">Save</button></div>
      </form>
      <form action={logout} className="mt-10"><button className="btn">Log out</button></form>
    </div>
  );
}
