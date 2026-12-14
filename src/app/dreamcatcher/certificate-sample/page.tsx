import { Certificate } from "@/components/certificate";
import { PrintButton } from "@/components/print-button";
export const metadata = { title: "Sample certificate | Dreamcatcher Academy" };
export default function Sample() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <p className="no-print mb-6">Sample. On a real certificate the name, course, number and date fill in automatically, and your signature is added from the admin panel.</p>
      <Certificate studentName="Student Name" courseTitle="Digital Marketing" certificateNo="DC-2026-SAMPLE" issuedOn="11 December 2026" signerName="Imdadul Hoque Riju" signerTitle="Dreamcatcher Academy" />
      <div className="mt-6"><PrintButton /></div>
    </div>
  );
}
