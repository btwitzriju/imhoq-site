import { redirect } from "next/navigation";

// imhoq.com/crm opens the CRM (admin auth guard sends to login if needed).
export default function CrmShortLink() {
  redirect("/admin/crm");
}
