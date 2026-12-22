import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { saveCrmSettings } from "@/lib/crm-actions";
import { CrmShell, Field, inputCls } from "@/components/crm-ui";
export const dynamic = "force-dynamic";

export default async function CrmSettings({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const sp = await searchParams;
  const s = await getSettings();
  return (
    <CrmShell title="CRM settings" saved={sp.saved} err={sp.err}>
      <p className="mt-2">
        These details appear on quotations and invoices. Phone, email and UPI ID come from{" "}
        <Link href="/admin/settings" className="underline">Site settings</Link> (currently {s.phone} · {s.email}{s.upi_id ? ` · UPI ${s.upi_id}` : ""}).
      </p>
      <form action={saveCrmSettings} className="mt-6 grid max-w-3xl gap-4 md:grid-cols-2">
        <Field label="Company name on invoices"><input name="crm_company_name" defaultValue={s.crm_company_name} className={inputCls} /></Field>
        <Field label="GST number (leave empty if none)"><input name="crm_gst_number" defaultValue={s.crm_gst_number} className={inputCls} /></Field>
        <Field label="Company address"><textarea name="crm_company_address" rows={3} defaultValue={s.crm_company_address} className={inputCls} /></Field>
        <Field label="Bank details shown on invoices"><textarea name="crm_bank_details" rows={3} placeholder={"Bank: ...\nAccount name: ...\nAccount no: ...\nIFSC: ..."} defaultValue={s.crm_bank_details} className={inputCls} /></Field>
        <div className="md:col-span-2">
          <Field label="Default invoice terms"><textarea name="crm_invoice_terms" rows={3} defaultValue={s.crm_invoice_terms} className={inputCls} /></Field>
        </div>
        <div><button className="btn btn-primary">Save settings</button></div>
      </form>
    </CrmShell>
  );
}
