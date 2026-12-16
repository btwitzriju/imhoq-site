import type { MetadataRoute } from "next";
import { getServices, getCourses, getPosts } from "@/lib/data";
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "https://imhoq.com";
  const [services, courses, posts] = await Promise.all([getServices(), getCourses(), getPosts()]);
  const fixed = ["", "/about", "/services", "/portfolio", "/blog", "/contact", "/dreamcatcher", "/dreamcatcher/courses", "/privacy", "/terms", "/refund-policy", "/course-access"];
  return [
    ...fixed.map((p) => ({ url: base + p })),
    ...services.map((s) => ({ url: `${base}/services/${s.slug}` })),
    ...courses.map((c) => ({ url: `${base}/dreamcatcher/courses/${c.slug}` })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}` })),
  ];
}
