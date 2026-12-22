import { cache } from "react";
import { query } from "./db";
import { dbReady } from "./flags";
import { site } from "./site";

export type FieldType = "text" | "textarea" | "image" | "toggle" | "url" | "phone" | "email" | "digits" | "upi";
export type Field = { key: string; label: string; section: string; type: FieldType; def: string; help?: string; max?: number };

// Every editable item of the site. An empty value in the database means "use the built-in default".
export const FIELDS: Field[] = [
  { key: "logo_url", label: "ImHoq logo", section: "Images", type: "image", def: "", help: "Header and footer logo. A transparent PNG works best." },
  { key: "academy_logo_url", label: "Dreamcatcher Academy logo", section: "Images", type: "image", def: "" },
  { key: "hero_photo_url", label: "Home page photo", section: "Images", type: "image", def: "", help: "Portrait photo in the home page top section." },
  { key: "about_photo_url", label: "About Me photo", section: "Images", type: "image", def: "" },

  { key: "hero_about_url", label: "About page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the About page. 1600 x 900 works best. Leave empty for the built-in header." },
  { key: "hero_services_url", label: "Services page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the Services page. 1600 x 900 works best." },
  { key: "hero_portfolio_url", label: "Portfolio page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the Portfolio page. 1600 x 900 works best." },
  { key: "hero_courses_url", label: "Courses page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the Courses page. 1600 x 900 works best." },
  { key: "hero_blog_url", label: "Blog page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the Blog page. 1600 x 900 works best." },
  { key: "hero_contact_url", label: "Contact page hero banner", section: "Hero banners", type: "image", def: "", help: "Animated banner at the top of the Contact page. 1600 x 900 works best." },

  { key: "home_headline", label: "Home page headline", section: "Home page", type: "textarea", def: "I help businesses grow with digital solutions and help people build future-ready skills." },
  { key: "home_subtext", label: "Home page sub-headline", section: "Home page", type: "textarea", def: "Imdadul Hoque Riju: Digital Marketer, Website Developer, Software Developer and AI Educator." },
  { key: "academy_tagline", label: "Dreamcatcher tagline", section: "Home page", type: "text", def: "Learn Skills. Build Your Future." },

  { key: "phone", label: "Phone number", section: "Contact", type: "phone", def: site.phone },
  { key: "email", label: "Email", section: "Contact", type: "email", def: site.email },
  { key: "whatsapp_number", label: "WhatsApp number (digits with country code, e.g. 919883681819)", section: "Contact", type: "digits", def: site.whatsapp },
  { key: "whatsapp_group_link", label: "WhatsApp group link", section: "Contact", type: "url", def: "", help: "Shown in the footer when filled." },
  { key: "facebook_url", label: "Facebook link", section: "Contact", type: "url", def: site.facebook },

  { key: "upi_id", label: "UPI ID for payments", section: "Payment", type: "upi", def: site.upiId },
  { key: "payee_name", label: "Name shown in the UPI app", section: "Payment", type: "text", def: site.payeeName },

  { key: "popup_enabled", label: "Show the enquiry popup to new visitors", section: "Popup", type: "toggle", def: "true" },
  { key: "popup_title", label: "Popup title", section: "Popup", type: "text", def: "Let’s talk about your goal" },
  { key: "popup_text", label: "Popup text", section: "Popup", type: "textarea", def: "Leave your details and I’ll get back to you." },

  { key: "chat_enabled", label: "Show the AI chat button (needs the AI key on the server)", section: "AI chat", type: "toggle", def: "true" },
  { key: "chat_extra", label: "Extra information the AI chat may use (offers, timings, address, answers to common questions)", section: "AI chat", type: "textarea", def: "" },

  { key: "notify_email", label: "Email that receives new lead, payment and enquiry alerts", section: "Alerts and booking", type: "email", def: site.email, help: "Needs the SMTP settings on the server." },
  { key: "booking_link", label: "Booking calendar link (Cal.com, Calendly or Google Calendar)", section: "Alerts and booking", type: "url", def: "", help: "Shown to people after they book a session." },

  { key: "about_known_as", label: "Known as", section: "About page box", type: "text", def: "ImHoq" },
  { key: "about_occupations", label: "Occupations", section: "About page box", type: "text", def: "Digital marketer, website developer, software developer, AI educator" },
  { key: "about_education", label: "Education", section: "About page box", type: "text", def: "M.Com" },
  { key: "about_training", label: "Training", section: "About page box", type: "text", def: "VFX, Arena Animation" },

  { key: "how_steps", label: "How it works, home page (one step per line: Title | Text)", section: "Home page sections", type: "textarea", max: 1500, def: "Tell me what you need | Send an enquiry, book a session or choose a course.\nGet a clear plan and price | I reply with what is included and what it costs.\nPay by UPI and start | Your booking or course access is confirmed after we check the payment." },
  { key: "faq", label: "Questions people ask, home page (one per line: Question | Answer)", section: "Home page sections", type: "textarea", max: 4000, def: "How do I pay? | Pay by UPI using the UPI ID on the payment page. After paying, send the transaction ID so we can confirm.\nWhen do I get course access? | After we confirm your payment, your course material and class schedule appear in your student account.\nAre the classes live? | Yes. Courses run as live online classes with practical projects. Classes are in Bengali with English terms.\nWill I get a certificate? | Yes. After the course duration ends you can request a certificate. It is issued once approved and can be verified online.\nCan I get a refund? | Our refund rules are on the Refund Policy page. Please read them before you pay." },
  { key: "service_steps", label: "How we work, on every service page (one step per line)", section: "Services page", type: "textarea", max: 1000, def: "You send an enquiry and we talk about your goal.\nI share a plan and a price.\nWe build it together and I deliver on the agreed date." },

  { key: "footer_about", label: "Footer description", section: "Footer", type: "textarea", def: "Digital solutions for businesses, and future-ready skills through Dreamcatcher Academy." },
  { key: "footer_copyright", label: "Footer copyright line", section: "Footer", type: "text", def: "© 2026 ImHoq. All rights reserved." },

  { key: "crm_company_name", label: "Company name on invoices", section: "CRM", type: "text", def: "ImHoq" },
  { key: "crm_company_address", label: "Company address on invoices", section: "CRM", type: "textarea", def: "" },
  { key: "crm_gst_number", label: "GST number (leave empty if none)", section: "CRM", type: "text", def: "" },
  { key: "crm_bank_details", label: "Bank details shown on invoices", section: "CRM", type: "textarea", def: "" },
  { key: "crm_invoice_terms", label: "Default invoice terms", section: "CRM", type: "textarea", max: 2000, def: "Payment by UPI or bank transfer. Please pay by the due date." },
  { key: "crm_owner_name", label: "Owner name (shown on quotations and invoices)", section: "CRM", type: "text", def: "Imdadul Hoque Riju" },
  { key: "crm_website", label: "Website shown on quotations and invoices", section: "CRM", type: "text", def: "imhoq.com" },
  { key: "crm_quotation_terms", label: "Default quotation terms", section: "CRM", type: "textarea", max: 2000, def: "This quotation is valid for 15 days. Work starts after advance payment." },

  { key: "signature_url", label: "Signature image for certificates (transparent PNG)", section: "Certificate", type: "image", def: "" },
  { key: "signer_name", label: "Certificate signer name", section: "Certificate", type: "text", def: "Imdadul Hoque Riju" },
  { key: "signer_title", label: "Certificate signer title", section: "Certificate", type: "text", def: "Dreamcatcher Academy" },
];

export type Settings = Record<string, string>;

// Read once per request. If the database is not ready, the built-in defaults are used.
export const getSettings = cache(async (): Promise<Settings> => {
  const out: Settings = Object.fromEntries(FIELDS.map((f) => [f.key, f.def]));
  if (!dbReady()) return out;
  try {
    const rows = await query<{ setting_key: string; setting_value: string }>("SELECT setting_key, setting_value FROM site_settings");
    for (const r of rows) if (r.setting_key in out && r.setting_value !== "") out[r.setting_key] = r.setting_value;
  } catch (e) {
    console.error("settings", e);
  }
  return out;
});

export function pairs(v: string): [string, string][] {
  return v.split("\n").map((l) => l.trim()).filter(Boolean).map((l): [string, string] => { const i = l.indexOf(" | "); return i < 0 ? [l, ""] : [l.slice(0, i).trim(), l.slice(i + 3).trim()]; });
}
export const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

export function wa(s: Settings, msg: string) {
  const n = s.whatsapp_number.replace(/\D/g, "");
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(msg)}` : "/contact";
}
