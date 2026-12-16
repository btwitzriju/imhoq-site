import { cache } from "react";
import { query } from "./db";
import { dbReady } from "./flags";
import { services as sService, courses as sCourse, sessions as sSession, portfolio as sPortfolio } from "./site";

// Public site data. It comes from the database (admin panel). If the database is not ready or a table is still empty,
// the built-in starter text from site.ts is shown, so the site is never blank.

export const parseList = (v: unknown): string[] => {
  if (typeof v !== "string" || !v.trim()) return [];
  try { const a = JSON.parse(v); if (Array.isArray(a)) return a.map(String); } catch { /* plain lines */ }
  return v.split("\n").map((s) => s.trim()).filter(Boolean);
};
export function durationLabel(d: number | null | undefined) {
  if (!d) return "Set by admin";
  if (d % 30 === 0) return d === 30 ? "1 month" : `${d / 30} months`;
  if (d % 7 === 0) return `${d / 7} weeks`;
  return `${d} days`;
}
const iso = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : typeof d === "string" ? d.slice(0, 10) : null);

async function rows<T>(sql: string, params: unknown[] = []): Promise<T[] | null> {
  if (!dbReady()) return null;
  try { return await query<T>(sql, params); } catch (e) { console.error("data", e); return null; }
}

export type Service = { slug: string; title: string; blurb: string; details: string; includes: string[]; whoFor: string[]; image: string };
export type Course = {
  id: number | null; slug: string; title: string; category: string; summary: string; description: string; level: string; mode: string; language: string;
  duration: string; durationDays: number | null; schedule: string; seats: number | null; startsOn: string | null; priceInr: number;
  learn: string[]; requirements: string[]; whoFor: string[]; syllabus: string[]; thumbnail: string;
};
export type Session = { slug: string; duration: string; title: string; priceInr: number | null; description: string; features: string[] };
export type Project = { slug: string; title: string; category: string; kind: string; summary: string; problem: string; solution: string; tools: string[]; deliverables: string[]; image: string; liveUrl: string };
export type Testimonial = { id: number; name: string; role: string; quote: string; photo: string };
export type Post = { slug: string; title: string; excerpt: string; body: string; cover: string; publishedAt: Date | null };

export const getServices = cache(async (): Promise<Service[]> => {
  const r = await rows<Record<string, unknown>>("SELECT * FROM services ORDER BY sort_order, id");
  if (!r || !r.length) return sService.map((s) => ({ slug: s.slug, title: s.title, blurb: s.blurb, details: s.details, includes: s.includes, whoFor: s.whoFor, image: "" }));
  return r.filter((x) => x.is_published).map((x) => ({ slug: String(x.slug), title: String(x.title), blurb: String(x.summary ?? ""), details: String(x.details ?? ""), includes: parseList(x.includes), whoFor: parseList(x.who_for), image: String(x.image_url ?? "") }));
});

export const getCourses = cache(async (): Promise<Course[]> => {
  const r = await rows<Record<string, unknown>>("SELECT * FROM courses ORDER BY sort_order, id");
  if (!r || !r.length) {
    return sCourse.map((c) => ({ id: null, slug: c.slug, title: c.title, category: c.title, summary: c.summary, description: c.description, level: c.level, mode: c.mode, language: c.language, duration: c.duration, durationDays: c.durationDays, schedule: c.schedule, seats: null, startsOn: null, priceInr: c.priceInr, learn: c.learn, requirements: c.requirements, whoFor: c.whoFor, syllabus: c.syllabus, thumbnail: "" }));
  }
  return r.filter((x) => x.is_published).map((x) => {
    const days = x.duration_days == null ? null : Number(x.duration_days);
    return {
      id: Number(x.id), slug: String(x.slug), title: String(x.title), category: String(x.category ?? ""), summary: String(x.summary ?? ""), description: String(x.description ?? ""),
      level: String(x.level ?? ""), mode: String(x.mode ?? ""), language: String(x.language ?? ""), duration: durationLabel(days), durationDays: days,
      schedule: String(x.schedule_text ?? ""), seats: x.seats == null ? null : Number(x.seats), startsOn: iso(x.starts_on), priceInr: Number(x.price_inr ?? 0),
      learn: parseList(x.what_you_learn), requirements: parseList(x.requirements), whoFor: parseList(x.who_for),
      syllabus: String(x.syllabus ?? "").split("\n").map((s) => s.replace(/^Module\s*\d+\s*:\s*/i, "").trim()).filter(Boolean), thumbnail: String(x.thumbnail_url ?? ""),
    };
  });
});
export const getCourse = async (slug: string) => (await getCourses()).find((c) => c.slug === slug) ?? null;

export const getSessions = cache(async (): Promise<Session[]> => {
  const r = await rows<Record<string, unknown>>("SELECT * FROM session_tiers ORDER BY sort_order, id");
  if (!r || !r.length) return sSession.map((s) => ({ slug: s.slug, duration: s.duration, title: s.title, priceInr: s.priceInr, description: s.description, features: s.features }));
  return r.filter((x) => x.is_active).map((x) => ({ slug: String(x.id), duration: String(x.duration_label ?? ""), title: String(x.title), priceInr: x.price_inr == null ? null : Number(x.price_inr), description: String(x.description ?? ""), features: parseList(x.features) }));
});
export const getSession = async (slug: string) => (await getSessions()).find((s) => s.slug === slug) ?? null;

export const getProjects = cache(async (): Promise<Project[]> => {
  const r = await rows<Record<string, unknown>>("SELECT * FROM portfolio_projects ORDER BY sort_order, id");
  if (!r || !r.length) return sPortfolio.map((p) => ({ slug: p.slug, title: p.title, category: p.category, kind: p.kind, summary: p.summary, problem: p.problem, solution: p.solution, tools: p.tools, deliverables: p.deliverables, image: "", liveUrl: "" }));
  return r.filter((x) => x.is_published).map((x) => ({ slug: String(x.slug), title: String(x.title), category: String(x.category ?? ""), kind: String(x.kind), summary: String(x.summary ?? ""), problem: String(x.problem ?? ""), solution: String(x.solution ?? ""), tools: parseList(x.tools), deliverables: parseList(x.deliverables), image: String(x.image_url ?? ""), liveUrl: String(x.live_url ?? "") }));
});

export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  const r = await rows<Record<string, unknown>>("SELECT * FROM testimonials WHERE is_published = 1 ORDER BY sort_order, id");
  return (r ?? []).map((x) => ({ id: Number(x.id), name: String(x.name), role: String(x.role ?? ""), quote: String(x.quote), photo: String(x.photo_url ?? "") }));
});

export const getPosts = cache(async (): Promise<Post[]> => {
  const r = await rows<Record<string, unknown>>("SELECT slug, title, excerpt, body, cover_url, published_at FROM blog_posts WHERE is_published = 1 ORDER BY COALESCE(published_at, created_at) DESC LIMIT 100");
  return (r ?? []).map((x) => ({ slug: String(x.slug), title: String(x.title), excerpt: String(x.excerpt ?? ""), body: String(x.body ?? ""), cover: String(x.cover_url ?? ""), publishedAt: x.published_at instanceof Date ? x.published_at : null }));
});
export const getPost = async (slug: string) => (await getPosts()).find((p) => p.slug === slug) ?? null;

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
