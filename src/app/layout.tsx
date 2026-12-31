import type { Metadata } from "next";
import "./globals.css";
import { AUTHOR, BRAND, DEFAULT_DESCRIPTION, LOGO_PATH, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "imhoq | Digital Marketer, Website & Software Developer and AI Educator",
    template: "%s | imhoq",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "imhoq", "Imdadul Hoque Riju", "digital marketing", "website development",
    "software development", "AI automation", "AI video production",
    "business digitalization", "Dreamcatcher Academy", "online courses",
    "Canning", "South 24 Parganas", "West Bengal",
  ],
  authors: [{ name: AUTHOR, url: "/about" }],
  creator: AUTHOR,
  publisher: BRAND,
  applicationName: BRAND,
  category: "Digital marketing, web development and online education",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    title: "imhoq | Digital Marketer, Website & Software Developer and AI Educator",
    description: DEFAULT_DESCRIPTION,
    url: "/",
    siteName: BRAND,
    locale: "en_IN",
    type: "website",
    images: [{ url: LOGO_PATH, width: 700, height: 245, alt: "imhoq logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "imhoq | Digital Marketer, Website & Software Developer and AI Educator",
    description: DEFAULT_DESCRIPTION,
    images: [{ url: LOGO_PATH, alt: "imhoq logo" }],
  },
  icons: {
    icon: [
      { url: "/icons/crm-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/crm-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/crm-apple-180.png?v=2", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
