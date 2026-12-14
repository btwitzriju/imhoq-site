import { notFound } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { policies } from "@/lib/policies";
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(policies).map((policy) => ({ policy })); }
export default async function Policy({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  const doc = policies[policy];
  if (!doc) notFound();
  return (
    <>
      <PageHead title={doc.title} icon="policy">Last updated: {doc.updated}</PageHead>
      <div className={`${wrap} max-w-3xl`}>
        {doc.sections.map((s) => (
          <section key={s.h} className="mb-8">
            <h2 className="font-display text-2xl font-bold text-ink">{s.h}</h2>
            {s.p.map((x) => <p key={x} className="mt-3">{x}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}
