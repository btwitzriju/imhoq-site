import Image from "next/image";
import dcLogo from "../../public/images/dreamcatcher-logo.png";

type Props = { studentName: string; courseTitle: string; certificateNo: string; issuedOn: string; signatureUrl?: string; signerName: string; signerTitle: string };

export function Certificate({ studentName, courseTitle, certificateNo, issuedOn, signatureUrl, signerName, signerTitle }: Props) {
  return (
    <div className="cert">
      <div className="cert-in">
        <Image src={dcLogo} alt="Dreamcatcher Academy" className="cert-logo" />
        <p className="cert-t">Certificate of Completion</p>
        <p className="cert-s">This is to certify that</p>
        <p className="cert-n">{studentName}</p>
        <p className="cert-s">has successfully completed the course</p>
        <p className="cert-c">{courseTitle}</p>
        <p className="cert-s">conducted by Dreamcatcher Academy</p>
        <div className="cert-f">
          <div><b>{issuedOn}</b><span className="cert-line">Date of issue</span></div>
          <div>
            <svg className="cert-seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#f26b1d" strokeWidth="4" /><circle cx="50" cy="50" r="38" fill="#d8a24f" opacity=".25" /><circle cx="50" cy="50" r="38" fill="none" stroke="#d8a24f" strokeWidth="1.5" /><text x="50" y="58" textAnchor="middle" fontFamily="Fraunces,serif" fontWeight="700" fontSize="26" fill="#1c2033">DC</text></svg>
            <span>No. {certificateNo}</span>
          </div>
          <div>
            <span className="cert-sig">{/* eslint-disable-next-line @next/next/no-img-element */}{signatureUrl && <img src={signatureUrl} alt="Signature" />}</span>
            <b>{signerName}</b><span className="cert-line">{signerTitle}</span>
          </div>
        </div>
        <p className="cert-v">Verify this certificate at imhoq.com/verify/{certificateNo}</p>
      </div>
    </div>
  );
}
