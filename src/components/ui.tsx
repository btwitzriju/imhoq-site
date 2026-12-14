import { site, waLink } from "@/lib/site";

export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="bg-mist">
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20">
        <h1 className="font-display text-4xl font-bold text-ink md:text-5xl">{title}</h1>
        {children && <p className="mt-4 max-w-2xl text-lg">{children}</p>}
      </div>
    </section>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center">{children}</div>;
}
export const wrap = "mx-auto max-w-6xl px-6 py-16";

export function AccountsSoon() {
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Student accounts open soon</h1>
      <p className="mt-4">Online sign-in is being set up. To join a course or ask a question, please call {site.phone} or message on WhatsApp.</p>
      <a href={waLink("Hi, I would like to know about the courses")} className="btn btn-primary mt-6 inline-block">Message on WhatsApp</a>
    </div>
  );
}
