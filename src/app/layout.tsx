import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://imhoq.com"),
  title: "ImHoq | Digital Marketer, Developer and AI Educator",
  description: "Imdadul Hoque Riju (ImHoq): websites, software, digital marketing and AI services, plus Dreamcatcher Academy online courses.",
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
