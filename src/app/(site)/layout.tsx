import { Header, Footer, WhatsAppFloat } from "@/components/chrome";
import { ChatWidget } from "@/components/chat-widget";
import { LeadPopup } from "@/components/lead-popup";
import { aiReady, dbReady } from "@/lib/flags";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (<><Header /><main>{children}</main><Footer /><WhatsAppFloat />{aiReady() && s.chat_enabled === "true" && <ChatWidget />}{dbReady() && s.popup_enabled === "true" && <LeadPopup title={s.popup_title} text={s.popup_text} />}</>);
}
