import { notFound } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { PayBox } from "@/components/pay-box";
import { courses, sessions } from "@/lib/site";
import { dbReady } from "@/lib/flags";
export function generateStaticParams() {
  return [...courses.map((c) => ({ kind: "course", slug: c.slug })), ...sessions.map((s) => ({ kind: "session", slug: s.slug }))];
}
export default async function Pay({ params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  if (kind !== "course" && kind !== "session") notFound();
  const item = kind === "course" ? courses.find((c) => c.slug === slug) : sessions.find((s) => s.slug === slug);
  if (!item) notFound();
  return (
    <>
      <PageHead title={`Pay for ${item.title}`} icon="pay">Pay by UPI, then send us the transaction ID.</PageHead>
      <div className={wrap}><PayBox title={item.title} slug={item.slug} amount={item.priceInr} kind={kind} canSubmit={dbReady()} /></div>
    </>
  );
}
