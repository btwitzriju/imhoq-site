import type { MetadataRoute } from "next";
import { getServices, getCourses, getPosts } from "@/lib/data";
import { policies } from "@/lib/policies";
import { getPageOverride } from "@/lib/pages";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Only public, indexable routes. Private areas (admin, CRM, client, student
// account/learn/id-card, payment and certificate-verification pages) are
// excluded here and disallowed/noindexed elsewhere. The sample certificate
// page is public marketing (linked from the academy footer), so it stays in
// at low priority.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, courses, posts] = await Promise.all([getServices(), getCourses(), getPosts()]);
  const policyEntries = await Promise.all(
    Object.entries(policies).map(async ([slug, doc]) => {
      const override = await getPageOverride(slug).catch(() => null);
      const parsed = new Date(doc.updated);
      const lastModified = override?.updated ?? (Number.isNaN(parsed.getTime()) ? undefined : parsed);
      return {
        url: `${SITE_URL}/${slug}`,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "yearly" as const,
        priority: 0.3,
      };
    }),
  );
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/services`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/dreamcatcher`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/dreamcatcher/courses`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/portfolio`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.7 },
    ...services.map((s) => ({
      url: `${SITE_URL}/services/${s.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...courses.map((c) => ({
      url: `${SITE_URL}/dreamcatcher/courses/${c.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      ...(p.publishedAt ? { lastModified: p.publishedAt } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/dreamcatcher/certificate-sample`, changeFrequency: "yearly", priority: 0.3 },
    ...policyEntries,
  ];
  // Guard against duplicate slugs coming from the database.
  return [...new Map(entries.map((e) => [e.url, e])).values()];
}
