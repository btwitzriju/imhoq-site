import Link from "next/link";
import { requireCrm, requireCrmAdmin } from "@/lib/crm-access";
import { FIELDS, getSettings } from "@/lib/settings";
import { saveSettings } from "@/lib/admin-actions";
import { PAGE_SLUGS } from "@/lib/pages";
import { CrmShell, inputCls } from "@/components/crm-ui";
import { FileField } from "@/components/file-field";
import { InstallAppHint } from "@/components/crm-pwa";
export const metadata = { title: "Settings | CRM | imhoq" };
export const dynamic = "force-dynamic";

// Everything editable in the website admin, inside CRM Settings:
// all site_settings fields (CRM, contact, payment, home, images, popup,
// AI chat, alerts, about, footer, certificate) save through the existing
// saveSettings action; whole CRUD sections are grouped link cards.
const CRUD_LINKS: [string, string, string][] = [
  ["Courses", "/admin/courses", "Dreamcatcher Academy courses, modules and lessons"],
  ["Students", "/admin/students", "Enrolments, payments and student accounts"],
  ["Clients", "/admin/clients", "Client logins, projects and files"],
  ["Certificates", "/admin/certificates", "Approve and issue certificates"],
  ["Services", "/admin/services", "Service pages on the website"],
  ["Portfolio", "/admin/portfolio", "Portfolio projects"],
  ["Testimonials", "/admin/testimonials", "Client testimonials"],
  ["Book a session", "/admin/sessions", "Session tiers and pricing"],
  ["Blog", "/admin/blog", "Blog posts (Add post)"],
  ["Website dashboard", "/admin", "Website stats, course payments and quick links (no CRM data)"],
];

export default async function CrmSettings({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  await requireCrmAdmin();
  const sp = await searchParams;
  const s = await getSettings();
  const sections = [...new Set(FIELDS.map((f) => f.section))];
  // CRM first, then the rest of the website settings in their existing order.
  sections.sort((a, b) => (a === "CRM" ? -1 : b === "CRM" ? 1 : 0));
  return (
    <CrmShell
      title="Settings"
      subtitle="CRM, company and website settings — everything editable in the admin is here."
      saved={sp.saved}
      err={sp.err}
    >
      <section className="crm-card mt-6">
        <h2 className="text-lg font-extrabold text-(--crm-ink)">imhoq CRM app</h2>
        <div className="mt-2"><InstallAppHint /></div>
      </section>

      <form action={saveSettings} className="mt-6 grid gap-4">
        <input type="hidden" name="return_to" value="/admin/crm/settings" />
        {sections.map((sec) => (
          <section key={sec} className="crm-card">
            <h2 className="text-lg font-extrabold text-(--crm-ink)">{sec === "CRM" ? "CRM & company" : sec}</h2>
            {sec === "CRM" && (
              <p className="mt-1 text-sm text-(--crm-dim)">
                These details appear on quotations and invoices. Phone, WhatsApp, email and UPI are in the Contact and Payment groups below.
              </p>
            )}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {FIELDS.filter((f) => f.section === sec).map((f) => {
                if (f.type === "image")
                  return (
                    <div key={f.key} className="[&_input]:text-sm [&_label]:text-(--crm-ink)">
                      <FileField name={`file__${f.key}`} clearName={`clear__${f.key}`} current={s[f.key] ?? ""} label={f.label} help={f.help} />
                    </div>
                  );
                if (f.type === "toggle")
                  return (
                    <label key={f.key} className="flex items-center gap-3 text-sm font-semibold text-(--crm-ink)">
                      <input type="checkbox" name={f.key} defaultChecked={s[f.key] === "true"} className="h-5 w-5 accent-[#0066cc]" /> {f.label}
                    </label>
                  );
                const wide = f.type === "textarea";
                return (
                  <label key={f.key} className={`block ${wide ? "md:col-span-2" : ""}`}>
                    <span className="text-xs font-bold uppercase tracking-wide text-(--crm-dim)">{f.label}</span>
                    {wide ? (
                      <textarea name={f.key} rows={(f.max ?? 0) > 1000 ? 8 : 3} defaultValue={s[f.key]} className={`${inputCls} mt-1`} />
                    ) : (
                      <input name={f.key} defaultValue={s[f.key]} className={`${inputCls} mt-1`} />
                    )}
                    {f.help && <span className="mt-1 block text-xs text-(--crm-dim)">{f.help}</span>}
                  </label>
                );
              })}
            </div>
          </section>
        ))}
        <div className="sticky bottom-20 z-10 flex justify-end md:bottom-4">
          <button className="btn btn-primary shadow-lg">Save all settings</button>
        </div>
      </form>

      <section className="crm-card mt-4">
        <h2 className="text-lg font-extrabold text-(--crm-ink)">Page text</h2>
        <p className="mt-1 text-sm text-(--crm-dim)">Edit the About Me page and the policy pages.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {PAGE_SLUGS.map(([slug, title]) => (
            <Link key={slug} href={`/admin/pages/${slug}`} className="flex items-center justify-between rounded-2xl bg-(--crm-surface2) p-3.5 font-semibold text-(--crm-ink) hover:bg-(--crm-soft)">
              {title} <span aria-hidden>→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="crm-card mt-4">
        <h2 className="text-lg font-extrabold text-(--crm-ink)">Website admin sections</h2>
        <p className="mt-1 text-sm text-(--crm-dim)">Courses, blog, services and the rest of the admin, one tap away.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {CRUD_LINKS.map(([label, href, desc]) => (
            <Link key={href} href={href} className="rounded-2xl bg-(--crm-surface2) p-3.5 hover:bg-(--crm-soft)">
              <span className="flex items-center justify-between font-bold text-(--crm-ink)">{label} <span aria-hidden>→</span></span>
              <span className="mt-0.5 block text-xs text-(--crm-dim)">{desc}</span>
            </Link>
          ))}
        </div>
      </section>
    </CrmShell>
  );
}
