import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL ?? "https://imhoq.com";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/files", "/client", "/dreamcatcher/account", "/dreamcatcher/learn", "/dreamcatcher/id-card"] }], sitemap: `${base}/sitemap.xml` };
}
