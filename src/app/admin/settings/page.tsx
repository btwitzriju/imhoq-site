import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { FIELDS, getSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/admin-actions";
import { FileField } from "@/components/file-field";
export const metadata = { title: "Site settings | Admin | imhoq" };
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-2.5 text-ink";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const s = await getSettings();
  const sections = [...new Set(FIELDS.map((f) => f.section))];
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Site settings</h1>
        <Link href="/admin" className="btn">Back to admin</Link>
      </div>
      <p className="mt-3">Change text, links and images here. Leave a box empty to use the built-in default. Changes appear on the site as soon as you save.</p>
      {q.saved && <p role="status" className="mt-4 rounded-lg border border-green-600 p-3 text-green-800">Saved.</p>}
      {q.err && <p role="alert" className="mt-4 rounded-lg border border-red-600 p-3 text-red-800">Some items were not saved: {q.err}</p>}
      <form action={saveSettings} className="mt-6 grid gap-10">
        {sections.map((sec) => (
          <section key={sec} className="grid gap-4">
            <h2 className="border-b border-line pb-1 font-display text-2xl font-bold text-ink">{sec}</h2>
            {FIELDS.filter((f) => f.section === sec).map((f) => {
              if (f.type === "image") return <FileField key={f.key} name={`file__${f.key}`} clearName={`clear__${f.key}`} current={s[f.key] ?? ""} label={f.label} help={f.help} />;
              if (f.type === "toggle") return <label key={f.key} className="flex items-center gap-3 text-sm font-semibold text-ink"><input type="checkbox" name={f.key} defaultChecked={s[f.key] === "true"} /> {f.label}</label>;
              return (
                <label key={f.key} className="text-sm font-semibold text-ink">{f.label}
                  {f.type === "textarea"
                    ? <textarea name={f.key} rows={(f.max ?? 0) > 1000 ? 10 : 3} defaultValue={s[f.key]} className={input} />
                    : <input name={f.key} defaultValue={s[f.key]} className={input} />}
                  {f.help && <span className="block text-xs font-normal">{f.help}</span>}
                </label>
              );
            })}
          </section>
        ))}
        <div className="sticky bottom-0 -mx-6 border-t border-line bg-white px-6 py-4"><button className="btn btn-primary">Save all changes</button></div>
      </form>
    </div>
  );
}
