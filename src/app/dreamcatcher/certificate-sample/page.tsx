import { Certificate } from "@/components/certificate";
import { PrintButton } from "@/components/print-button";
import { ACADEMY_LOGO_PATH, pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Sample Certificate",
  absoluteTitle: "Sample Certificate | Dreamcatcher Academy",
  description: "See a sample Dreamcatcher Academy certificate. Real certificates are issued by imhoq after course completion and can be verified online.",
  path: "/dreamcatcher/certificate-sample",
  image: ACADEMY_LOGO_PATH,
  imageAlt: "Dreamcatcher Academy logo",
  siteName: "Dreamcatcher Academy",
});
export default function Sample() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="sr-only">Sample certificate — Dreamcatcher Academy</h1>
      <p className="no-print mb-6">Sample. On a real certificate the name, course, number and date fill in automatically, and your signature is added from the admin panel.</p>
      <Certificate studentName="Student Name" courseTitle="Digital Marketing" certificateNo="DC-2026-SAMPLE" issuedOn="11 December 2026" signerName="Imdadul Hoque Riju" signerTitle="Dreamcatcher Academy" />
      <div className="mt-6"><PrintButton /></div>
    </div>
  );
}
