import { cache } from "react";
import { query } from "./db";
import { dbReady } from "./flags";
import { policies } from "./policies";

// Pages whose text the admin can edit (stored in the policy_pages table). Without an edit, the built-in text is shown.
export const ABOUT_DEFAULT = "**Imdadul Hoque Riju**, founder of **imhoq**, is a digital marketer, website developer, software developer and AI educator. He provides digital services to businesses and teaches technology skills online through Dreamcatcher Academy.\n\n## Work\n\nRiju designs and builds business websites and landing pages, develops custom software such as dashboards and workflow tools, and plans digital marketing campaigns. His work also covers business digitalization, which moves manual processes onto online tools, and AI automation for repetitive tasks. He also produces video using AI-assisted workflows.\n\n## Education and training\n\nRiju is a B.Com graduate of the University of Calcutta (2021) and is in the final year of his M.Com at NSOU (Netaji Subhas Open University). Alongside this, he has extensive hands-on experience in website development, software development, digital marketing and AI work.\n\n## Dreamcatcher Academy\n\nDreamcatcher Academy is the education brand he runs, with the tagline “Learn Skills. Build Your Future.” It offers online courses in website development, software development, AI video making, digital marketing, and AI tools and automation, aimed at people who want practical, future-ready skills.\n\n## Contact\n\nEnquiries about services and courses can be made through the contact details given on this website.";

export const PAGE_SLUGS: [string, string][] = [["about", "About Me"], ...Object.entries(policies).map(([slug, p]) => [slug, p.title] as [string, string])];

export function defaultBody(slug: string): string {
  if (slug === "about") return ABOUT_DEFAULT;
  const doc = policies[slug];
  return doc ? doc.sections.map((s) => `## ${s.h}\n\n${s.p.join("\n\n")}`).join("\n\n") : "";
}
export function defaultTitle(slug: string): string {
  return slug === "about" ? "About Me" : policies[slug]?.title ?? slug;
}

export type PageRow = { title: string; body: string; updated: Date | null };
export const getPageOverride = cache(async (slug: string): Promise<PageRow | null> => {
  if (!dbReady()) return null;
  try {
    const r = (await query<{ title: string; body: string; updated_at: Date }>("SELECT title, body, updated_at FROM policy_pages WHERE slug = ?", [slug]))[0];
    return r ? { title: r.title, body: r.body, updated: r.updated_at } : null;
  } catch (e) {
    console.error("pages", e);
    return null;
  }
});
