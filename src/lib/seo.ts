import type { Metadata } from "next";

// Shared SEO helpers for the public site. Brand is "imhoq" (lowercase);
// Dreamcatcher Academy is the course brand under it.
export const SITE_URL = (process.env.SITE_URL ?? "https://imhoq.com").replace(/\/+$/, "");
export const BRAND = "imhoq";
export const ACADEMY = "Dreamcatcher Academy";
export const AUTHOR = "Imdadul Hoque Riju";
export const LOGO_PATH = "/images/imhoq-logo.png";
export const ACADEMY_LOGO_PATH = "/images/dreamcatcher-logo.png";
export const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61593379142144";
export const INSTAGRAM_URL = "https://www.instagram.com/im_hoq/";

export const DEFAULT_DESCRIPTION =
  "imhoq by Imdadul Hoque Riju: website development, custom software, digital marketing, AI automation and AI video services from Jibantala, Canning, West Bengal, plus Dreamcatcher Academy online courses.";

/** Strip markdown/HTML-ish markup and clamp to a meta-description length. */
export function cleanText(value: string | null | undefined, max = 160): string {
  const text = (value ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

type PageMetaOptions = {
  /** Page title without the brand suffix (the root template adds "| imhoq"),
   *  unless `absoluteTitle` is set. */
  title: string;
  description: string;
  /** Canonical path, e.g. "/about". Omit for noindex utility pages. */
  path?: string;
  /** Social-share image URL/path. Defaults to the imhoq logo. */
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  /** Full title to use as-is (no template suffix), e.g. Dreamcatcher pages. */
  absoluteTitle?: string;
  /** Site name for OpenGraph. Defaults to "imhoq". */
  siteName?: string;
  noIndex?: boolean;
  publishedTime?: string;
  keywords?: string[];
};

/** Unique title + description + canonical + OpenGraph/Twitter for one page. */
export function pageMetadata(opts: PageMetaOptions): Metadata {
  const description = cleanText(opts.description) || DEFAULT_DESCRIPTION;
  const fullTitle = opts.absoluteTitle ?? `${opts.title} | ${BRAND}`;
  const image = opts.image || LOGO_PATH;
  const imageAlt = opts.imageAlt || `${opts.siteName ?? BRAND} logo`;
  return {
    title: opts.absoluteTitle ? { absolute: opts.absoluteTitle } : opts.title,
    description,
    ...(opts.keywords?.length ? { keywords: opts.keywords } : {}),
    ...(opts.path ? { alternates: { canonical: opts.path } } : {}),
    ...(opts.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: fullTitle,
      description,
      ...(opts.path ? { url: opts.path } : {}),
      siteName: opts.siteName ?? BRAND,
      locale: "en_IN",
      type: opts.type ?? "website",
      ...(opts.type === "article"
        ? { authors: [AUTHOR], ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}) }
        : {}),
      images: [{ url: image, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [{ url: image, alt: imageAlt }],
    },
  };
}

/** Safe JSON-LD payload for <script type="application/ld+json">. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
