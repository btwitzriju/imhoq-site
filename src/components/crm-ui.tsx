import Link from "next/link";
import type { ReactNode } from "react";
import { label } from "@/lib/crm";

export const inputCls =
  "w-full rounded-xl border border-(--crm-border) bg-(--crm-surface) px-3 py-2.5 text-sm text-(--crm-ink)";
export const smallBtn =
  "inline-flex items-center gap-1 rounded-xl border border-(--crm-border) bg-(--crm-surface) px-3 py-1.5 text-xs font-semibold text-(--crm-ink) hover:bg-(--crm-surface2)";
export const waBtn =
  "inline-flex items-center gap-1 rounded-xl bg-[#25d366]/15 px-3 py-1.5 text-xs font-bold text-[#128c4a] hover:bg-[#25d366]/25";
export const cardCls = "crm-card";
export const pillCls = (active: boolean) =>
  `rounded-full px-3 py-1.5 text-sm font-semibold ${active ? "bg-(--crm-accent) text-white" : "border border-(--crm-border) bg-(--crm-surface) text-(--crm-ink)"}`;

// Page header inside the CRM shell (sidebar / bottom nav live in admin/crm/layout.tsx).
export function CrmShell({
  title, subtitle, children, saved, err, msg,
}: { title: string; subtitle?: string; children: ReactNode; saved?: string; err?: string; msg?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-(--crm-ink) md:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-(--crm-dim)">{subtitle}</p>}
      {msg && (
        <p role="status" className="no-print mt-4 rounded-xl bg-(--crm-soft) px-4 py-2.5 text-sm font-bold text-(--crm-accent)">{msg}</p>
      )}
      {saved && (
        <p role="status" className="no-print mt-4 rounded-xl bg-(--crm-soft) px-4 py-2.5 text-sm font-bold text-(--crm-accent)">Saved.</p>
      )}
      {err && (
        <p role="alert" className="no-print mt-4 rounded-xl bg-(--crm-dangerbg) px-4 py-2.5 text-sm font-bold text-(--crm-danger)">{err}</p>
      )}
      {children}
    </div>
  );
}

export function Stat({
  label: l, value, href, tone,
}: { label: string; value: string; href?: string; tone?: "warn" | "accent" | "dark" }) {
  const dark = tone === "dark";
  const inner = (
    <>
      <div className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-white/60" : "text-(--crm-dim)"}`}>{l}</div>
      <div className={`crm-num mt-1 text-2xl font-extrabold tracking-tight ${dark ? "text-white" : tone === "warn" ? "text-(--crm-warn)" : tone === "accent" ? "text-(--crm-accent)" : "text-(--crm-ink)"}`}>{value}</div>
    </>
  );
  const cls = dark ? "block rounded-2xl bg-[#0a1f5c] p-4" : "crm-card block hover:bg-(--crm-surface2)";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Tile({ label: l, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-(--crm-surface2) px-3 py-2.5 text-center">
      <div className="text-[11px] font-bold uppercase tracking-wider text-(--crm-dim)">{l}</div>
      <div className="crm-num mt-0.5 font-extrabold text-(--crm-ink)">{value}</div>
    </div>
  );
}

export function Badge({ value }: { value: string }) {
  const danger = ["overdue", "lost", "high", "blocked", "rejected", "cancelled"].includes(value);
  const warn = ["due", "partially_paid", "pending", "waiting_client", "on_hold", "medium", "warm", "sent", "draft"].includes(value);
  const good = ["paid", "won", "accepted", "completed", "done", "active", "hot"].includes(value);
  const cls = danger
    ? "bg-(--crm-dangerbg) text-(--crm-danger)"
    : warn
      ? "bg-(--crm-warnbg) text-(--crm-warn)"
      : good
        ? "bg-(--crm-soft) text-(--crm-accent)"
        : "bg-(--crm-surface2) text-(--crm-dim)";
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${cls}`}>{label(value)}</span>;
}

export function Field({ label: l, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wide text-(--crm-dim)">{l}</span>
      <span className="mt-1 block">{children}</span>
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

// List of card rows (table markup, card styling). Document views keep real tables.
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="crm-rows w-full min-w-[560px] text-left text-sm md:min-w-[720px]">
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export const td = "text-(--crm-ink)";
export const tr = "";

export function Empty({ children }: { children: ReactNode }) {
  return <div className="crm-empty mt-4">{children}</div>;
}

export function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  return (
    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-(--crm-soft) text-xs font-extrabold text-(--crm-accent)">
      {initials}
    </span>
  );
}
