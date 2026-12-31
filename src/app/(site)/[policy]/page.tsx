import { notFound } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { RichText } from "@/components/rich-text";
import { policies } from "@/lib/policies";
import { getPageOverride } from "@/lib/pages";
import { cleanText, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  const doc = policies[policy];
  if (!doc) return pageMetadata({ title: "Page not found", description: "This imhoq page could not be found.", noIndex: true });
  const o = await getPageOverride(policy);
  const firstText = o?.body ? cleanText(o.body.replace(/^##[^\n]*\n?/, "")) : doc.sections[0]?.p[0] ?? "";
  return pageMetadata({
    title: o?.title || doc.title,
    description: firstText || `${doc.title} for imhoq and Dreamcatcher Academy.`,
    path: `/${policy}`,
  });
}
export const dynamic = "force-dynamic";
export default async function Policy({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  const doc = policies[policy];
  if (!doc) notFound();
  const o = await getPageOverride(policy);
  return (
    <>
      <PageHead title={o?.title || doc.title} icon="policy">Last updated: {o?.updated ? o.updated.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : doc.updated}</PageHead>
      <div className={`${wrap} max-w-3xl`}>
        {o ? <RichText text={o.body} /> : doc.sections.map((s) => (
          <section key={s.h} className="mb-8">
            <h2 className="font-display text-2xl font-bold text-ink">{s.h}</h2>
            {s.p.map((x) => <p key={x} className="mt-3">{x}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}
