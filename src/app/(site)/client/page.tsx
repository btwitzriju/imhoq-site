import { redirect } from "next/navigation";
import { PageHead, wrap } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { site, waLink } from "@/lib/site";
export const metadata = { title: "Client area | ImHoq" };
export default async function Client() {
  const user = await currentUser();
  if (!user) redirect("/client/login");
  if (user.role === "student") redirect("/dreamcatcher/account");
  return (
    <>
      <PageHead title={`Welcome, ${user.full_name}`} icon="services">Your client area.</PageHead>
      <div className={`${wrap} max-w-3xl`}>
        <p>Your project updates, quotes and invoices will appear here. For anything urgent, call {site.phone} or message on WhatsApp.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={waLink("Hi, I am a client of ImHoq")} className="btn btn-primary">Message on WhatsApp</a>
          <form action={logout}><button className="btn">Log out</button></form>
        </div>
      </div>
    </>
  );
}
