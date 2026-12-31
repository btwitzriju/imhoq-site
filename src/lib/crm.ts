// Shared CRM constants and formatting helpers (admin CRM section).
export const LEAD_STATUSES = ["new", "contacted", "interested", "meeting", "proposal_sent", "negotiation", "won", "lost"] as const;
export const LEAD_SOURCES = ["website", "popup", "contact", "facebook", "instagram", "whatsapp", "referral", "google", "walk_in", "other"] as const;
export const SERVICES = ["Website", "Software", "Digital Marketing", "Facebook Ads", "AI Automation", "AI Video", "Course", "Other"] as const;
export const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected", "expired"] as const;
export const PROJECT_STATUSES = ["not_started", "in_progress", "waiting_client", "review", "completed", "on_hold"] as const;
export const PAY_METHODS = ["upi", "bank", "cash", "card", "online", "other"] as const;
export const FOLLOWUP_TYPES = ["call", "whatsapp", "meeting", "payment", "proposal", "other"] as const;
export const TEAM_ROLES = ["Developer", "Designer", "Marketer", "Video Editor", "Support", "Intern", "Freelancer", "Other"] as const;

export const label = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const inr = (v: number | string | null | undefined) =>
  "₹" + Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
// mysql2 returns DATE as a Date object (timezone Z) or a string; normalise to yyyy-mm-dd.
export const dateStr = (v: unknown): string => {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
};
export const todayStr = () => new Date().toISOString().slice(0, 10);

// Click-to-chat WhatsApp link for an Indian number typed in any common format.
export function waChat(phone: string | null | undefined, msg: string): string | null {
  let d = (phone ?? "").replace(/\D/g, "");
  if (d.length === 10) d = "91" + d;
  if (d.length < 11) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
}

export type Item = { service_name: string; description: string | null; quantity: number; rate: number; amount: number };

// Items are typed one per line: Service name | description | quantity | rate
// (description, quantity and rate may be left out; quantity defaults to 1).
export function parseItems(raw: string): Item[] {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((line) => {
      const [service = "", description = "", qty = "", rate = ""] = line.split("|").map((s) => s.trim());
      const quantity = num(qty) > 0 ? num(qty) : 1;
      const r = Math.max(0, num(rate));
      return {
        service_name: service.slice(0, 160) || "Service",
        description: description.slice(0, 255) || null,
        quantity,
        rate: r,
        amount: Math.round(quantity * r * 100) / 100,
      };
    });
}
export const itemsToText = (items: Item[]) =>
  items.map((i) => [i.service_name, i.description ?? "", i.quantity, i.rate].join(" | ")).join("\n");

export function totals(items: Item[], discount: number, gstPercent: number) {
  const subtotal = Math.round(items.reduce((s, i) => s + i.amount, 0) * 100) / 100;
  const disc = Math.min(Math.max(0, discount), subtotal);
  const gstAmount = Math.round((subtotal - disc) * (Math.max(0, gstPercent) / 100) * 100) / 100;
  return { subtotal, discount: disc, gstAmount, total: Math.round((subtotal - disc + gstAmount) * 100) / 100 };
}

// Payment state of an invoice, derived from total vs paid and the due date.
export function invoiceState(total: number, paid: number, dueDate: string, stored: string): string {
  if (stored === "cancelled") return "cancelled";
  if (stored === "draft") return "draft";
  if (paid >= total && total > 0) return "paid";
  if (dueDate && dueDate < todayStr()) return "overdue";
  if (paid > 0) return "partially_paid";
  return "due";
}

// Amount in words in the Indian numbering system (thousand / lakh / crore),
// for the "Amount in words" line on invoices and quotations.
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
}
function threeDigits(n: number): string {
  const h = Math.floor(n / 100), rest = n % 100;
  return [h ? ONES[h] + " Hundred" : "", rest ? twoDigits(rest) : ""].filter(Boolean).join(" ");
}
export function amountInWords(value: number): string {
  const total = Math.round(Math.max(0, num(value)) * 100) / 100;
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);
  let words = "Zero";
  if (rupees > 0) {
    const crore = Math.floor(rupees / 10000000);
    const lakh = Math.floor((rupees % 10000000) / 100000);
    const thousand = Math.floor((rupees % 100000) / 1000);
    const rest = rupees % 1000;
    words = [
      crore ? threeDigits(crore) + " Crore" : "",
      lakh ? twoDigits(lakh) + " Lakh" : "",
      thousand ? twoDigits(thousand) + " Thousand" : "",
      rest ? threeDigits(rest) : "",
    ].filter(Boolean).join(" ");
  }
  return `Rupees ${words}${paise ? ` and ${twoDigits(paise)} Paise` : ""} Only`;
}
