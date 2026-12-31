import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/crm",
          "/api",
          "/files",
          "/client",
          "/dreamcatcher/account",
          "/dreamcatcher/learn",
          "/dreamcatcher/id-card",
          "/pay",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
