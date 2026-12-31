import { notFound } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { PayBox } from "@/components/pay-box";
import { getCourse, getSession } from "@/lib/data";
import { dbReady } from "@/lib/flags";
import { getSettings, wa } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  const item = kind === "course" ? await getCourse(slug) : kind === "session" ? await getSession(slug) : null;
  return pageMetadata({
    title: item ? `Pay for ${item.title}` : "Payment",
    description: "Pay imhoq by UPI, then send the transaction ID to confirm.",
    noIndex: true,
  });
}
export default async function Pay({ params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  if (kind !== "course" && kind !== "session") notFound();
  const item = kind === "course" ? await getCourse(slug) : await getSession(slug);
  if (!item) notFound();
  const s = await getSettings();
  if (item.priceInr == null) {
    return (<><PageHead title={item.title} icon="pay">Please ask for the price.</PageHead>
      <div className={wrap}><a className="btn btn-primary" href={wa(s, `Hi, I would like to book ${item.title}. What is the price?`)}>Ask on WhatsApp</a></div></>);
  }
  return (
    <>
      <PageHead title={`Pay for ${item.title}`} icon="pay">Pay by UPI, then send us the transaction ID.</PageHead>
      <div className={wrap}><PayBox title={item.title} slug={item.slug} amount={item.priceInr} kind={kind} canSubmit={dbReady()} bookingLink={s.booking_link} upiId={s.upi_id} payeeName={s.payee_name} waHref={wa(s, `I paid ₹${item.priceInr} for ${item.title}. Sending the payment screenshot.`)} /></div>
    </>
  );
}
