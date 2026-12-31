import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { dbReady } from "@/lib/flags";
import { getSettings } from "@/lib/settings";
import { fmtDate } from "@/lib/learn";
import { Certificate } from "@/components/certificate";
import { PrintButton } from "@/components/print-button";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Verify Certificate",
  absoluteTitle: "Verify Certificate | Dreamcatcher Academy",
  description: "Verify a Dreamcatcher Academy certificate issued by imhoq.",
  siteName: "Dreamcatcher Academy",
  noIndex: true,
});
export const dynamic = "force-dynamic";

export default async function Verify({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  if (!dbReady() || !/^[A-Za-z0-9-]{6,30}$/.test(no)) notFound();
  const c = (await query<{ certificate_no: string; student_name: string; course_title: string; issued_at: Date }>("SELECT certificate_no, student_name, course_title, issued_at FROM certificates WHERE certificate_no = ? AND status = 'approved'", [no]))[0];
  if (!c) notFound();
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="sr-only">Certificate verification — Dreamcatcher Academy</h1>
      <p className="no-print mb-6 rounded-xl border border-green-600 p-4 text-green-800">This certificate is genuine. It was issued by Dreamcatcher Academy to <b>{c.student_name}</b> for the course <b>{c.course_title}</b> on {fmtDate(c.issued_at)}.</p>
      <Certificate studentName={c.student_name} courseTitle={c.course_title} certificateNo={c.certificate_no} issuedOn={fmtDate(c.issued_at)} signatureUrl={s.signature_url || undefined} signerName={s.signer_name} signerTitle={s.signer_title} />
      <div className="no-print mt-6"><PrintButton /></div>
    </div>
  );
}
