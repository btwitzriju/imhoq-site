import Image from "next/image";
import Link from "next/link";
import dcLogo from "../../../public/images/dreamcatcher-logo.png";
import { WhatsAppFloat } from "@/components/chrome";
import { ChatWidget } from "@/components/chat-widget";
import { LeadPopup } from "@/components/lead-popup";
import { currentUser } from "@/lib/auth";
import { aiReady, dbReady } from "@/lib/flags";
export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <Link href="/dreamcatcher" aria-label="Dreamcatcher Academy home"><Image src={dcLogo} alt="Dreamcatcher" priority className="h-10 w-auto" /></Link>
          <nav aria-label="Academy" className="flex flex-wrap items-center gap-5 text-[15px]">
            <Link href="/dreamcatcher/courses" className="hover:text-ink">Courses</Link>
            {user ? <Link href="/dreamcatcher/account" className="btn btn-primary !py-2 !px-5 text-sm">My account</Link> : <>
              <Link href="/dreamcatcher/login" className="hover:text-ink">Student Login</Link>
              <Link href="/dreamcatcher/register" className="btn btn-primary !py-2 !px-5 text-sm">Register</Link>
            </>}
            <Link href="/" className="hover:text-ink">← imhoq.com</Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="bg-ink py-8 text-center text-sm text-[#c4c9dc]">
        <p>Dreamcatcher Academy, by ImHoq. Learn Skills. Build Your Future.</p>
        <p className="mt-2"><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link> · <Link href="/course-access" className="hover:text-white">Course Access</Link> · <Link href="/terms" className="hover:text-white">Terms</Link></p>
      </footer>
      <WhatsAppFloat />
      {aiReady() && <ChatWidget />}
      {dbReady() && <LeadPopup />}
    </>
  );
}
