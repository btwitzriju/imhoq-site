import Link from "next/link";
import { PageHead, wrap } from "@/components/ui";
import { getServices } from "@/lib/data";
export const metadata = { title: "Services | ImHoq" };
export const dynamic = "force-dynamic";
export default async function Services() {
  const services = await getServices();
  return (
    <>
      <PageHead title="Services" icon="services">Ways I can help your business grow online.</PageHead>
      <div className={`${wrap} grid md:grid-cols-2 md:gap-x-12`}>
        {services.map((s) => (
          <Link key={s.slug} href={`/services/${s.slug}`} className="group border-b border-line py-7">
            <h2 className="font-display text-xl font-semibold text-ink group-hover:text-ember">{s.title}</h2>
            <p className="mt-2">{s.blurb}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
