import type { Metadata } from "next";
import "./globals.css";
import { Header, Footer, WhatsAppFloat } from "@/components/chrome";

export const metadata: Metadata = {
  title: "ImHoq | Digital Marketer, Developer and AI Educator",
  description: "Imdadul Hoque Riju (ImHoq): websites, software, digital marketing and AI services, plus Dreamcatcher Academy online courses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap" />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
