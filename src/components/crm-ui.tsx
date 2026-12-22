import Link from "next/link";
import type { ReactNode } from "react";
import { label } from "@/lib/crm";

export const inputCls = "w-full rounded-lg border border-line bg-white px-3 py-2 text-ink";
export const smallBtn = "btn !px-3 !py-1 text-xs";

export function CrmNav() {
  const tabs: [string, string][] = [
    ["Dashboard", "/admin/crm"], ["Leads", "/admin/crm/leads"], ["Customers", "/admin/crm/customers"],
    ["Students", "/admin/students"], ["Quotations", "/admin/crm/quotations"], ["Invoices", "/admin/crm/invoices"],
    ["Payments", "/admin/crm/payments"], ["Projects", "/admin/crm/projects"], ["Renewals", "/admin/crm/renewals"],
    ["Follow-ups", "/admin/crm/followups"], ["Team", "/admin/crm/team"], ["Reports", "/admin/crm/reports"],
    ["CRM settings", "/admin/crm/settings"],
  ];
  return (
    <nav aria-label="CRM" className="no-print mt-4 flex gap-1 overflow-x-auto pb-1 text-sm">
      {tabs.map(([l, href]) => (
        <Link key={href} href={href} className="whitespace-nowrap rounded-full bg-mist px-3 py-1.5 font-semibold text-ink hover:bg-line">{l}</Link>
      ))}
    </nav>
  );
}

export function CrmShell({ title, children, saved, err }: { title: string; children: ReactNode; saved?: string; err?: string }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
      <CrmNav />
      {saved && <p className="no-print mt-4 rounded-xl border border-line bg-mist px-4 py-2 font-semibold text-ink">Saved.</p>}
      {err && <p className="no-print mt-4 rounded-xl border border-ember px-4 py-2 font-semibold text-ink">{err}</p>}
      {children}
    </div>
  );
}

export function Stat({ label: l, value, href }: { label: string; value: string; href?: string }) {
  const inner = (
    <>
      <div className="text-sm font-semibold">{l}</div>
      <div className="font-display text-2xl font-bold text-ink">{value}</div>
    </>
  );
  const cls = "rounded-2xl border border-line bg-white p-4";
  return href ? <Link href={href} className={`${cls} block hover:bg-mist`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Badge({ value }: { value: string }) {
  const hot = ["overdue", "lost", "high", "blocked"].includes(value);
  const good = ["paid", "won", "accepted", "completed", "done"].includes(value);
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${hot ? "bg-ember text-white" : good ? "bg-mist text-ink" : "border border-line text-ink"}`}>
      {label(value)}
    </span>
  );
}

export function Field({ label: l, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {l}
      <span className="mt-1 block font-normal">{children}</span>
    </label>
  );
}

export function Options({ values, current }: { values: readonly string[]; current?: string | null }) {
  return (
    <>
      {values.map((v) => (
        <option key={v} value={v} selected={v === current}>{label(v)}</option>
      ))}
    </>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-ink">
            {head.map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export const td = "py-2 pr-3 align-top";
export const tr = "border-b border-line align-top";
