import { Header, Footer, WhatsAppFloat } from "@/components/chrome";
import { ChatWidget } from "@/components/chat-widget";
import { LeadPopup } from "@/components/lead-popup";
import { aiReady, dbReady } from "@/lib/flags";

export const dynamic = "force-dynamic";
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<><Header /><main>{children}</main><Footer /><WhatsAppFloat />{aiReady() && <ChatWidget />}{dbReady() && <LeadPopup />}</>);
}
