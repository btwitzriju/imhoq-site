import { PageHead, wrap } from "@/components/ui";
import { portfolio, services } from "@/lib/site";
export const metadata = { title: "Portfolio | ImHoq" };
const label: Record<string, string> = { live: "Live project", in_progress: "In progress", sample: "Sample project" };
export default function Portfolio() {
  return (
    <>
      <PageHead title="Portfolio">Sample projects show the kind of work I do. Real client projects are added as they are completed.</PageHead>
      <div className={wrap}>
        <ul className="mb-8 flex flex-wrap gap-2">{services.map((s) => <li key={s.slug} className="rounded-full border border-line px-4 py-1.5 text-sm text-ink">{s.title}</li>)}</ul>
        <div className="grid gap-6 md:grid-cols-3">
          {portfolio.map((p) => (
            <article key={p.slug} className="rounded-2xl border border-line p-6">
              <span className="rounded-full border border-line px-3 py-0.5 text-sm font-semibold text-ink">{label[p.kind]}</span>
              <h2 className="mt-3 font-display text-xl font-semibold text-ink">{p.title}</h2>
              <p className="mt-1 text-sm">{p.category}</p>
              <p className="mt-3">{p.summary}</p>
              <details className="mt-4">
                <summary className="cursor-pointer font-semibold text-ink">See details</summary>
                <h3 className="mt-3 font-semibold text-ink">The problem</h3><p>{p.problem}</p>
                <h3 className="mt-3 font-semibold text-ink">What I did</h3><p>{p.solution}</p>
                <h3 className="mt-3 font-semibold text-ink">Tools</h3><p>{p.tools.join(", ")}</p>
                <h3 className="mt-3 font-semibold text-ink">What is included</h3>
                <ul className="mt-1 grid gap-1">{p.deliverables.map((d) => <li key={d} className="border-l-2 border-ember pl-3">{d}</li>)}</ul>
              </details>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
