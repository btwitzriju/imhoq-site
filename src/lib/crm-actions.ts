"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { requireAdmin, hashPassword } from "./auth";
import { requireCrm, ensureTeamSchema, ensureMessageSchema, parsePermissions, CRM_PERMISSIONS } from "./crm-access";
import { LEAD_STATUSES, QUOTE_STATUSES, PROJECT_STATUSES, PAY_METHODS, FOLLOWUP_TYPES, parseItems, totals, num } from "./crm";

const t = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").replace(/\r/g, "").trim().slice(0, max);
const id = (fd: FormData, k = "id") => { const v = Math.round(Number(fd.get(k))); return Number.isFinite(v) && v > 0 ? v : 0; };
const money = (fd: FormData, k: string) => Math.max(0, Math.round(num(fd.get(k)) * 100) / 100);
const date = (fd: FormData, k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(t(fd, k, 10)) ? t(fd, k, 10) : null);
const optId = (fd: FormData, k: string) => id(fd, k) || null;
function back(path: string, msg = "saved=1"): never {
  revalidatePath("/admin/crm", "layout");
  redirect(`${path}?${msg}`);
}
const err = (path: string, m: string): never => back(path, `err=${encodeURIComponent(m)}`);

// ---------------- leads ----------------
export async function saveLead(fd: FormData) {
  await requireCrm('leads');
  const lid = id(fd);
  const name = t(fd, "name", 120);
  if (name.length < 2) err("/admin/crm/leads", "Lead needs a name.");
  const status = t(fd, "status", 20);
  const vals = [
    name, t(fd, "email", 190).toLowerCase() || null, t(fd, "phone", 20) || null,
    t(fd, "source", 30) || "other", t(fd, "interest", 120) || null, t(fd, "message", 2000) || null,
    (LEAD_STATUSES as readonly string[]).includes(status) ? status : "new",
    t(fd, "notes", 2000) || null, t(fd, "business_name", 160) || null,
    money(fd, "budget") || null,
    ["hot", "warm", "cold"].includes(t(fd, "score", 10)) ? t(fd, "score", 10) : "warm",
    t(fd, "lost_reason", 120) || null, date(fd, "next_followup_on"), optId(fd, "assigned_to"),
  ];
  if (lid) {
    await run(
      "UPDATE leads SET name=?, email=?, phone=?, source=?, interest=?, message=?, status=?, notes=?, business_name=?, budget=?, score=?, lost_reason=?, next_followup_on=?, assigned_to=? WHERE id=?",
      [...vals, lid]
    );
  } else {
    await run(
      "INSERT INTO leads (name, email, phone, source, interest, message, status, notes, business_name, budget, score, lost_reason, next_followup_on, assigned_to) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      vals
    );
  }
  back("/admin/crm/leads");
}
// Quick status + "ki boleche" note update from the leads list row.
export async function updateLeadStatus(fd: FormData) {
  await requireCrm('leads');
  const lid = id(fd);
  const status = t(fd, "status", 20);
  const said = t(fd, "said", 500);
  if (!lid) err("/admin/crm/leads", "Lead not found.");
  const lead = (await query<{ notes: string | null }>("SELECT notes FROM leads WHERE id = ?", [lid]))[0];
  if (!lead) err("/admin/crm/leads", "Lead not found.");
  let notes = lead.notes ?? "";
  if (said) {
    const day = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
    notes = (`[${day}] ${said}` + (notes ? `\n${notes}` : "")).slice(0, 2000);
  }
  await run("UPDATE leads SET status = ?, notes = ? WHERE id = ?", [
    (LEAD_STATUSES as readonly string[]).includes(status) ? status : "new",
    notes || null,
    lid,
  ]);
  const rq = t(fd, "return_q", 60), rs = t(fd, "return_status", 20);
  const qs = new URLSearchParams({ msg: "Status saved.", updated: String(lid) });
  if (rq) qs.set("q", rq);
  if (rs) qs.set("status", rs);
  back("/admin/crm/leads", `${qs.toString()}#lead-${lid}`);
}
export async function deleteLeadCrm(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM leads WHERE id = ?", [id(fd)]);
  back("/admin/crm/leads");
}
export async function convertLead(fd: FormData) {
  await requireCrm('leads'); await requireCrm('customers');
  const lid = id(fd);
  const lead = (await query<{ name: string; email: string | null; phone: string | null; business_name: string | null; customer_id: number | null }>(
    "SELECT name, email, phone, business_name, customer_id FROM leads WHERE id = ?", [lid]))[0];
  if (!lead) err("/admin/crm/leads", "Lead not found.");
  let customerId = lead.customer_id;
  if (!customerId) {
    const r = await run(
      "INSERT INTO crm_customers (name, business_name, phone, email) VALUES (?, ?, ?, ?)",
      [lead.name, lead.business_name, lead.phone, lead.email]
    );
    customerId = r.insertId;
  }
  await run("UPDATE leads SET status = 'won', customer_id = ? WHERE id = ?", [customerId, lid]);
  back(`/admin/crm/customers/${customerId}`);
}

// ---------------- lead CSV import ----------------
// Minimal CSV parser: quoted fields, escaped "" quotes, commas/newlines in quotes, CRLF, BOM.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", inQuotes = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}
const phoneKey = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
};
// Tomorrow in IST (UTC+5:30) as yyyy-mm-dd, plus extra days.
function istDatePlus(days: number): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export async function importLeadsCsv(fd: FormData) {
  await requireCrm('leads');
  const file = fd.get("csv");
  if (!(file instanceof File) || file.size === 0) err("/admin/crm/leads", "Choose a CSV file to import.");
  if ((file as File).size > 2 * 1024 * 1024) err("/admin/crm/leads", "CSV file is too large (max 2 MB).");
  const rows = parseCsv(await (file as File).text());
  if (rows.length < 2) err("/admin/crm/leads", "CSV has no data rows.");
  // Map columns by header name so both lead-list formats work:
  // Block,Bazar,Business Name,Category,Phone,Email,Address,Website,Rating,Reviews
  // and Priority,Business Name,Category,Phone,Block,Bazar,Address,Suggested Service,Source,Status,Notes
  const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");
  const head = rows[0].map(norm);
  const col = (...names: string[]) => {
    for (const n of names) { const i = head.indexOf(norm(n)); if (i >= 0) return i; }
    return -1;
  };
  const ci = {
    block: col("Block"), bazar: col("Bazar"), name: col("Business Name", "Business", "Name"),
    category: col("Category"), phone: col("Phone", "Contact", "Mobile"), email: col("Email"),
    address: col("Address"), website: col("Website"), rating: col("Rating"), reviews: col("Reviews"),
    service: col("Suggested Service", "Service", "Interest"), notes: col("Notes"),
  };
  if (ci.name < 0 || ci.phone < 0) err("/admin/crm/leads", "CSV needs Business Name and Phone columns.");
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");

  const existing = await query<{ phone: string | null }>(
    "SELECT phone FROM leads WHERE phone IS NOT NULL AND phone <> ''"
  );
  const seen = new Set(existing.map((r) => phoneKey(r.phone ?? "")).filter(Boolean));

  let imported = 0, skippedDuplicate = 0, skippedInvalid = 0;
  for (const r of rows.slice(1, 2001)) {
    const business = get(r, ci.name).slice(0, 160);
    const phone = get(r, ci.phone).slice(0, 20);
    const key = phoneKey(phone);
    if (business.length < 2 || key.length < 10) { skippedInvalid++; continue; }
    if (seen.has(key)) { skippedDuplicate++; continue; }
    seen.add(key);
    const block = get(r, ci.block), bazar = get(r, ci.bazar);
    const source = `Google Business - ${block}${bazar ? `/${bazar}` : ""}`.slice(0, 120);
    const noteParts = [
      get(r, ci.category) && `Category: ${get(r, ci.category)}`,
      get(r, ci.address) && `Address: ${get(r, ci.address)}`,
      get(r, ci.website) && `Website: ${get(r, ci.website)}`,
      get(r, ci.rating) && `Rating: ${get(r, ci.rating)}${get(r, ci.reviews) ? ` (${get(r, ci.reviews)} reviews)` : ""}`,
      get(r, ci.notes),
    ].filter(Boolean);
    // Stagger outreach 30/day starting tomorrow IST.
    const due = istDatePlus(1 + Math.floor(imported / 30));
    const res = await run(
      `INSERT INTO leads (name, email, phone, source, interest, message, status, notes, business_name, score, next_followup_on)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        business.slice(0, 120), get(r, ci.email).toLowerCase().slice(0, 190) || null, phone,
        source, "Website", null, "new", noteParts.join("\n").slice(0, 2000) || null,
        business, "warm", due,
      ]
    );
    await run(
      "INSERT INTO crm_followups (lead_id, type, due_on, status, notes) VALUES (?, 'whatsapp', ?, 'pending', ?)",
      [res.insertId, due, `WhatsApp outreach: ${business} (${phone})${block || bazar ? ` — ${block}/${bazar}` : ""}. Website offer message pathao.`]
    );
    imported++;
  }
  const msg = `Import done: ${imported} lead imported, ${skippedDuplicate} duplicate phone skipped, ${skippedInvalid} invalid row skipped. Follow-up set 30/day from tomorrow.`;
  back("/admin/crm/leads", `msg=${encodeURIComponent(msg)}`);
}

// ---------------- customers ----------------
export async function saveCustomer(fd: FormData) {
  await requireCrm('customers');
  const cid = id(fd);
  const name = t(fd, "name", 120);
  if (name.length < 2) err("/admin/crm/customers", "Customer needs a name.");
  const vals = [
    optId(fd, "user_id"), name, t(fd, "business_name", 160) || null, t(fd, "phone", 20) || null,
    t(fd, "email", 190).toLowerCase() || null, t(fd, "address", 1000) || null, t(fd, "city", 80) || null,
    t(fd, "gst_number", 20) || null, t(fd, "website", 255) || null, t(fd, "facebook_page", 255) || null,
    t(fd, "tags", 255) || null, t(fd, "notes", 2000) || null,
  ];
  if (cid) {
    await run("UPDATE crm_customers SET user_id=?, name=?, business_name=?, phone=?, email=?, address=?, city=?, gst_number=?, website=?, facebook_page=?, tags=?, notes=? WHERE id=?", [...vals, cid]);
    back(`/admin/crm/customers/${cid}`);
  }
  const r = await run("INSERT INTO crm_customers (user_id, name, business_name, phone, email, address, city, gst_number, website, facebook_page, tags, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", vals);
  back(`/admin/crm/customers/${r.insertId}`);
}
export async function deleteCustomer(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_customers WHERE id = ?", [id(fd)]);
  back("/admin/crm/customers");
}

// ---------------- quotations & invoices ----------------
async function nextNo(table: "crm_quotations" | "crm_invoices", col: "quote_no" | "invoice_no", prefix: string) {
  const year = new Date().getFullYear();
  const rows = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} LIKE ?`, [`${prefix}-${year}-%`]);
  return `${prefix}-${year}-${String((rows[0]?.n ?? 0) + 1).padStart(3, "0")}`;
}

export async function saveQuotation(fd: FormData) {
  await requireCrm('quotations');
  const qid = id(fd);
  const items = parseItems(t(fd, "items", 8000));
  if (!items.length) err("/admin/crm/quotations", "Add at least one item line.");
  const gst = Math.min(100, money(fd, "gst_percent"));
  const tt = totals(items, money(fd, "discount"), gst);
  const status = t(fd, "status", 20);
  const vals = [
    optId(fd, "customer_id"), optId(fd, "lead_id"), date(fd, "issue_date") ?? new Date().toISOString().slice(0, 10),
    date(fd, "valid_until"), tt.subtotal, tt.discount, gst, tt.gstAmount, tt.total,
    (QUOTE_STATUSES as readonly string[]).includes(status) ? status : "draft",
    t(fd, "terms", 3000) || null, t(fd, "notes", 2000) || null,
  ];
  let quoteId = qid;
  if (qid) {
    await run("UPDATE crm_quotations SET customer_id=?, lead_id=?, issue_date=?, valid_until=?, subtotal=?, discount=?, gst_percent=?, gst_amount=?, total=?, status=?, terms=?, notes=? WHERE id=?", [...vals, qid]);
    await run("DELETE FROM crm_quotation_items WHERE quotation_id = ?", [qid]);
  } else {
    const r = await run(
      "INSERT INTO crm_quotations (quote_no, customer_id, lead_id, issue_date, valid_until, subtotal, discount, gst_percent, gst_amount, total, status, terms, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [await nextNo("crm_quotations", "quote_no", "QT"), ...vals]
    );
    quoteId = r.insertId;
  }
  for (const i of items)
    await run("INSERT INTO crm_quotation_items (quotation_id, service_name, description, quantity, rate, amount) VALUES (?,?,?,?,?,?)",
      [quoteId, i.service_name, i.description, i.quantity, i.rate, i.amount]);
  back(`/admin/crm/quotations/${quoteId}`);
}
export async function deleteQuotation(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_quotations WHERE id = ?", [id(fd)]);
  back("/admin/crm/quotations");
}
export async function quotationToInvoice(fd: FormData) {
  await requireCrm('quotations'); await requireCrm('invoices');
  const qid = id(fd);
  const q = (await query<Record<string, unknown>>("SELECT * FROM crm_quotations WHERE id = ?", [qid]))[0];
  if (!q) err("/admin/crm/quotations", "Quotation not found.");
  let customerId = q.customer_id ? Number(q.customer_id) : 0;
  if (!customerId && q.lead_id) {
    // Convert the lead first so the invoice has a customer.
    const lead = (await query<{ name: string; email: string | null; phone: string | null; business_name: string | null; customer_id: number | null }>(
      "SELECT name, email, phone, business_name, customer_id FROM leads WHERE id = ?", [Number(q.lead_id)]))[0];
    if (lead) {
      customerId = lead.customer_id ?? (await run("INSERT INTO crm_customers (name, business_name, phone, email) VALUES (?,?,?,?)",
        [lead.name, lead.business_name, lead.phone, lead.email])).insertId;
      await run("UPDATE leads SET status = 'won', customer_id = ? WHERE id = ?", [customerId, Number(q.lead_id)]);
    }
  }
  if (!customerId) err(`/admin/crm/quotations/${qid}`, "Choose a customer (or a lead) on the quotation first.");
  const r = await run(
    "INSERT INTO crm_invoices (invoice_no, customer_id, quotation_id, issue_date, due_date, subtotal, discount, gst_percent, gst_amount, total, status, terms, notes) VALUES (?,?,?,?,DATE_ADD(CURDATE(), INTERVAL 7 DAY),?,?,?,?,?,'sent',?,?)",
    [await nextNo("crm_invoices", "invoice_no", "INV"), customerId, qid, new Date().toISOString().slice(0, 10),
     q.subtotal, q.discount, q.gst_percent, q.gst_amount, q.total, q.terms, q.notes]
  );
  const items = await query<{ service_name: string; description: string | null; quantity: number; rate: number; amount: number }>(
    "SELECT service_name, description, quantity, rate, amount FROM crm_quotation_items WHERE quotation_id = ?", [qid]);
  for (const i of items)
    await run("INSERT INTO crm_invoice_items (invoice_id, service_name, description, quantity, rate, amount) VALUES (?,?,?,?,?,?)",
      [r.insertId, i.service_name, i.description, i.quantity, i.rate, i.amount]);
  await run("UPDATE crm_quotations SET status = 'accepted', customer_id = ? WHERE id = ?", [customerId, qid]);
  back(`/admin/crm/invoices/${r.insertId}`);
}

export async function saveInvoice(fd: FormData) {
  await requireCrm('invoices');
  const iid = id(fd);
  const customerId = id(fd, "customer_id");
  if (!customerId) err("/admin/crm/invoices", "Choose a customer.");
  const items = parseItems(t(fd, "items", 8000));
  if (!items.length) err("/admin/crm/invoices", "Add at least one item line.");
  const gst = Math.min(100, money(fd, "gst_percent"));
  const tt = totals(items, money(fd, "discount"), gst);
  const status = ["draft", "sent", "cancelled"].includes(t(fd, "status", 20)) ? t(fd, "status", 20) : "sent";
  const vals = [
    customerId, date(fd, "issue_date") ?? new Date().toISOString().slice(0, 10), date(fd, "due_date"),
    tt.subtotal, tt.discount, gst, tt.gstAmount, tt.total,
    fd.get("is_recurring") ? 1 : 0, status, t(fd, "terms", 3000) || null, t(fd, "notes", 2000) || null,
  ];
  let invoiceId = iid;
  if (iid) {
    await run("UPDATE crm_invoices SET customer_id=?, issue_date=?, due_date=?, subtotal=?, discount=?, gst_percent=?, gst_amount=?, total=?, is_recurring=?, status=?, terms=?, notes=? WHERE id=?", [...vals, iid]);
    await run("DELETE FROM crm_invoice_items WHERE invoice_id = ?", [iid]);
  } else {
    const r = await run(
      "INSERT INTO crm_invoices (invoice_no, customer_id, issue_date, due_date, subtotal, discount, gst_percent, gst_amount, total, is_recurring, status, terms, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [await nextNo("crm_invoices", "invoice_no", "INV"), ...vals]
    );
    invoiceId = r.insertId;
  }
  for (const i of items)
    await run("INSERT INTO crm_invoice_items (invoice_id, service_name, description, quantity, rate, amount) VALUES (?,?,?,?,?,?)",
      [invoiceId, i.service_name, i.description, i.quantity, i.rate, i.amount]);
  back(`/admin/crm/invoices/${invoiceId}`);
}
export async function deleteInvoice(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_invoices WHERE id = ?", [id(fd)]);
  back("/admin/crm/invoices");
}
// Copy a (monthly) invoice to a new invoice with today's date.
export async function copyInvoice(fd: FormData) {
  await requireCrm('invoices');
  const iid = id(fd);
  const inv = (await query<Record<string, unknown>>("SELECT * FROM crm_invoices WHERE id = ?", [iid]))[0];
  if (!inv) err("/admin/crm/invoices", "Invoice not found.");
  const r = await run(
    "INSERT INTO crm_invoices (invoice_no, customer_id, quotation_id, issue_date, due_date, subtotal, discount, gst_percent, gst_amount, total, is_recurring, status, terms, notes) VALUES (?,?,?,CURDATE(),DATE_ADD(CURDATE(), INTERVAL 7 DAY),?,?,?,?,?,?,'sent',?,?)",
    [await nextNo("crm_invoices", "invoice_no", "INV"), inv.customer_id, inv.quotation_id, inv.subtotal, inv.discount,
     inv.gst_percent, inv.gst_amount, inv.total, inv.is_recurring, inv.terms, inv.notes]
  );
  const items = await query<{ service_name: string; description: string | null; quantity: number; rate: number; amount: number }>(
    "SELECT service_name, description, quantity, rate, amount FROM crm_invoice_items WHERE invoice_id = ?", [iid]);
  for (const i of items)
    await run("INSERT INTO crm_invoice_items (invoice_id, service_name, description, quantity, rate, amount) VALUES (?,?,?,?,?,?)",
      [r.insertId, i.service_name, i.description, i.quantity, i.rate, i.amount]);
  back(`/admin/crm/invoices/${r.insertId}`);
}

// ---------------- payments ----------------
export async function addPayment(fd: FormData) {
  await requireCrm('invoices');
  const iid = id(fd, "invoice_id");
  const amount = money(fd, "amount");
  const inv = (await query<{ customer_id: number }>("SELECT customer_id FROM crm_invoices WHERE id = ?", [iid]))[0];
  if (!inv || amount <= 0) err(iid ? `/admin/crm/invoices/${iid}` : "/admin/crm/invoices", "Enter a payment amount.");
  const method = t(fd, "method", 10);
  await run("INSERT INTO crm_payments (invoice_id, customer_id, amount, paid_on, method, transaction_id, notes) VALUES (?,?,?,?,?,?,?)",
    [iid, inv.customer_id, amount, date(fd, "paid_on") ?? new Date().toISOString().slice(0, 10),
     (PAY_METHODS as readonly string[]).includes(method) ? method : "upi",
     t(fd, "transaction_id", 60) || null, t(fd, "notes", 1000) || null]);
  back(`/admin/crm/invoices/${iid}`);
}
export async function deletePayment(fd: FormData) {
  await requireAdmin();
  const iid = id(fd, "invoice_id");
  await run("DELETE FROM crm_payments WHERE id = ?", [id(fd)]);
  back(iid ? `/admin/crm/invoices/${iid}` : "/admin/crm/payments");
}

// ---------------- projects ----------------
export async function saveProjectCrm(fd: FormData) {
  await requireCrm('projects');
  const pid = id(fd);
  const name = t(fd, "name", 160);
  if (!name) err("/admin/crm/projects", "Project needs a name.");
  const status = t(fd, "status", 20);
  const vals = [
    optId(fd, "customer_id"), name, t(fd, "service", 120) || null,
    (PROJECT_STATUSES as readonly string[]).includes(status) ? status : "not_started",
    date(fd, "start_on"), date(fd, "deadline"), money(fd, "value"), optId(fd, "assigned_to"), t(fd, "notes", 2000) || null,
  ];
  if (pid) {
    await run("UPDATE crm_projects SET customer_id=?, name=?, service=?, status=?, start_on=?, deadline=?, value=?, assigned_to=?, notes=? WHERE id=?", [...vals, pid]);
    back(`/admin/crm/projects/${pid}`);
  }
  const r = await run("INSERT INTO crm_projects (customer_id, name, service, status, start_on, deadline, value, assigned_to, notes) VALUES (?,?,?,?,?,?,?,?,?)", vals);
  back(`/admin/crm/projects/${r.insertId}`);
}
export async function deleteProjectCrm(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_projects WHERE id = ?", [id(fd)]);
  back("/admin/crm/projects");
}
export async function addProjectTask(fd: FormData) {
  await requireCrm('projects');
  const pid = id(fd, "project_id");
  const title = t(fd, "title", 200);
  if (!pid || !title) err("/admin/crm/projects", "Write the checklist item.");
  await run("INSERT INTO crm_project_tasks (project_id, title, due_on) VALUES (?, ?, ?)", [pid, title, date(fd, "due_on")]);
  back(`/admin/crm/projects/${pid}`);
}
export async function toggleProjectTask(fd: FormData) {
  await requireCrm('projects');
  const pid = id(fd, "project_id");
  await run("UPDATE crm_project_tasks SET is_done = 1 - is_done WHERE id = ? AND project_id = ?", [id(fd), pid]);
  back(`/admin/crm/projects/${pid}`);
}
export async function deleteProjectTask(fd: FormData) {
  await requireAdmin();
  const pid = id(fd, "project_id");
  await run("DELETE FROM crm_project_tasks WHERE id = ? AND project_id = ?", [id(fd), pid]);
  back(`/admin/crm/projects/${pid}`);
}

// ---------------- renewals ----------------
export async function saveRenewal(fd: FormData) {
  await requireCrm('renewals');
  const rid = id(fd);
  const service = t(fd, "service_name", 160);
  const expiry = date(fd, "expiry_on");
  if (!service || !expiry) err("/admin/crm/renewals", "Service name and expiry date are needed.");
  const vals = [
    optId(fd, "customer_id"), service, date(fd, "start_on"), expiry, money(fd, "amount"),
    ["active", "renewed", "cancelled"].includes(t(fd, "status", 20)) ? t(fd, "status", 20) : "active",
    t(fd, "notes", 2000) || null,
  ];
  if (rid) await run("UPDATE crm_renewals SET customer_id=?, service_name=?, start_on=?, expiry_on=?, amount=?, status=?, notes=? WHERE id=?", [...vals, rid]);
  else await run("INSERT INTO crm_renewals (customer_id, service_name, start_on, expiry_on, amount, status, notes) VALUES (?,?,?,?,?,?,?)", vals);
  back("/admin/crm/renewals");
}
export async function deleteRenewal(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_renewals WHERE id = ?", [id(fd)]);
  back("/admin/crm/renewals");
}

// ---------------- follow-ups ----------------
export async function saveFollowup(fd: FormData) {
  await requireCrm('followups');
  const fid = id(fd);
  const due = date(fd, "due_on");
  if (!due) err("/admin/crm/followups", "Pick a follow-up date.");
  const type = t(fd, "type", 20);
  const vals = [
    optId(fd, "lead_id"), optId(fd, "customer_id"),
    (FOLLOWUP_TYPES as readonly string[]).includes(type) ? type : "call",
    due, t(fd, "status", 10) === "done" ? "done" : "pending",
    optId(fd, "assigned_to"), t(fd, "notes", 2000) || null, t(fd, "result_note", 2000) || null,
  ];
  if (fid) await run("UPDATE crm_followups SET lead_id=?, customer_id=?, type=?, due_on=?, status=?, assigned_to=?, notes=?, result_note=? WHERE id=?", [...vals, fid]);
  else await run("INSERT INTO crm_followups (lead_id, customer_id, type, due_on, status, assigned_to, notes, result_note) VALUES (?,?,?,?,?,?,?,?)", vals);
  back("/admin/crm/followups");
}
export async function doneFollowup(fd: FormData) {
  await requireCrm('followups');
  await run("UPDATE crm_followups SET status = 'done', result_note = ? WHERE id = ?", [t(fd, "result_note", 2000) || null, id(fd)]);
  back("/admin/crm/followups");
}
export async function deleteFollowup(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_followups WHERE id = ?", [id(fd)]);
  back("/admin/crm/followups");
}

// ---------------- team ----------------
export async function saveTeamMember(fd: FormData) {
  await requireAdmin();
  const mid = id(fd);
  const name = t(fd, "name", 120);
  if (name.length < 2) err("/admin/crm/team", "Team member needs a name.");
  const vals = [
    name, t(fd, "role", 80) || "Team member", t(fd, "phone", 20) || null,
    t(fd, "email", 190).toLowerCase() || null, date(fd, "joined_on"),
    t(fd, "pay_type", 20) === "per_project" ? "per_project" : "monthly",
    money(fd, "pay_amount"), t(fd, "status", 10) === "inactive" ? "inactive" : "active",
    t(fd, "notes", 2000) || null,
  ];
  if (mid) {
    await run("UPDATE crm_team_members SET name=?, role=?, phone=?, email=?, joined_on=?, pay_type=?, pay_amount=?, status=?, notes=? WHERE id=?", [...vals, mid]);
    back(`/admin/crm/team/${mid}`);
  }
  const r = await run("INSERT INTO crm_team_members (name, role, phone, email, joined_on, pay_type, pay_amount, status, notes) VALUES (?,?,?,?,?,?,?,?,?)", vals);
  back(`/admin/crm/team/${r.insertId}`);
}
export async function deleteTeamMember(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_team_members WHERE id = ?", [id(fd)]);
  back("/admin/crm/team");
}
export async function addTeamPayment(fd: FormData) {
  await requireAdmin();
  const mid = id(fd, "member_id");
  const amount = money(fd, "amount");
  if (!mid || amount <= 0) err("/admin/crm/team", "Enter a payment amount.");
  await run("INSERT INTO crm_team_payments (member_id, period_label, amount, paid_on, method, notes) VALUES (?,?,?,?,?,?)",
    [mid, t(fd, "period_label", 40) || new Date().toISOString().slice(0, 7), amount,
     date(fd, "paid_on") ?? new Date().toISOString().slice(0, 10),
     ["upi", "bank", "cash", "other"].includes(t(fd, "method", 10)) ? t(fd, "method", 10) : "upi",
     t(fd, "notes", 1000) || null]);
  back(`/admin/crm/team/${mid}`);
}
export async function deleteTeamPayment(fd: FormData) {
  await requireAdmin();
  const mid = id(fd, "member_id");
  await run("DELETE FROM crm_team_payments WHERE id = ?", [id(fd)]);
  back(mid ? `/admin/crm/team/${mid}` : "/admin/crm/team");
}
export async function saveTeamTask(fd: FormData) {
  await requireAdmin();
  const tid = id(fd);
  const title = t(fd, "title", 200);
  if (!title) err("/admin/crm/team", "Task needs a title.");
  const vals = [
    title, optId(fd, "assigned_to"), optId(fd, "customer_id"), optId(fd, "project_id"),
    ["low", "normal", "high"].includes(t(fd, "priority", 10)) ? t(fd, "priority", 10) : "normal",
    ["todo", "in_progress", "done", "blocked"].includes(t(fd, "status", 20)) ? t(fd, "status", 20) : "todo",
    date(fd, "due_on"), t(fd, "notes", 2000) || null,
  ];
  if (tid) await run("UPDATE crm_team_tasks SET title=?, assigned_to=?, customer_id=?, project_id=?, priority=?, status=?, due_on=?, notes=? WHERE id=?", [...vals, tid]);
  else await run("INSERT INTO crm_team_tasks (title, assigned_to, customer_id, project_id, priority, status, due_on, notes) VALUES (?,?,?,?,?,?,?,?)", vals);
  back("/admin/crm/team");
}
export async function setTeamTaskStatus(fd: FormData) {
  await requireAdmin();
  const status = t(fd, "status", 20);
  if (["todo", "in_progress", "done", "blocked"].includes(status))
    await run("UPDATE crm_team_tasks SET status = ? WHERE id = ?", [status, id(fd)]);
  back("/admin/crm/team");
}
export async function deleteTeamTask(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM crm_team_tasks WHERE id = ?", [id(fd)]);
  back("/admin/crm/team");
}

// ---------------- CRM settings (stored in site_settings) ----------------
export async function saveCrmSettings(fd: FormData) {
  await requireAdmin();
  const keys: [string, string, number][] = [
    ["crm_company_name", "CRM company name", 160], ["crm_company_address", "CRM company address", 500],
    ["crm_gst_number", "GST number", 20], ["crm_bank_details", "Bank details for invoices", 500],
    ["crm_invoice_terms", "Invoice terms", 2000],
  ];
  for (const [key, lbl, max] of keys) {
    await run(
      "INSERT INTO site_settings (setting_key, setting_value, label, section) VALUES (?, ?, ?, 'CRM') ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
      [key, t(fd, key, max), lbl]
    );
  }
  back("/admin/crm/settings");
}

// ---------------- team login (admin only) ----------------
// Creates/links a users row (role='team') for a team member, sets permissions,
// optionally resets the password. Password is never shown after save.
export async function saveTeamLogin(fd: FormData) {
  await requireAdmin();
  const mid = id(fd, "member_id");
  if (!mid) err("/admin/crm/team", "Team member not found.");
  const schema = await ensureTeamSchema();
  if (!schema.ok) err(`/admin/crm/team/${mid}`, `Login system setup failed: ${schema.error ?? "database cannot be updated"}. Ask your developer to run the ALTER TABLE statements.`);
  const member = (await query<{ id: number; name: string; phone: string | null; user_id: number | null }>(
    "SELECT id, name, phone, user_id FROM crm_team_members WHERE id = ?", [mid]))[0];
  if (!member) err("/admin/crm/team", "Team member not found.");
  const email = t(fd, "login_email", 190).toLowerCase();
  const password = String(fd.get("login_password") ?? "");
  const perms = parsePermissions(fd.getAll("perm").join(","));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err(`/admin/crm/team/${mid}`, "Enter a valid login email.");
  if (!member.user_id && password.length < 8) err(`/admin/crm/team/${mid}`, "Set a temporary password of at least 8 characters.");
  if (member.user_id && password && password.length < 8) err(`/admin/crm/team/${mid}`, "New password must be at least 8 characters (or leave blank to keep the old one).");
  const clash = (await query<{ id: number; role: string }>("SELECT id, role FROM users WHERE email = ?", [email]))[0];
  if (clash && clash.id !== member.user_id)
    err(`/admin/crm/team/${mid}`, "This email already has an account. Use a different email for the team login.");
  let userId = member.user_id;
  if (!userId) {
    const r = await run("INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, 'team')",
      [email, await hashPassword(password), member.name, member.phone]);
    userId = r.insertId;
  } else if (password) {
    await run("UPDATE users SET email = ?, password_hash = ? WHERE id = ? AND role = 'team'",
      [email, await hashPassword(password), userId]);
    await run("DELETE FROM sessions WHERE user_id = ?", [userId]); // force re-login with new password
  } else {
    await run("UPDATE users SET email = ? WHERE id = ? AND role = 'team'", [email, userId]);
  }
  await run("UPDATE crm_team_members SET user_id = ?, permissions = ?, email = COALESCE(email, ?) WHERE id = ?",
    [userId, perms.join(","), email, mid]);
  back(`/admin/crm/team/${mid}`, "msg=" + encodeURIComponent("Login saved. Share the email and temporary password with the member."));
}
// Disable a member's login: member goes inactive (blocks CRM) and sessions end.
export async function disableTeamLogin(fd: FormData) {
  await requireAdmin();
  const mid = id(fd, "member_id");
  const schema = await ensureTeamSchema();
  if (schema.ok && mid) {
    const m = (await query<{ user_id: number | null }>("SELECT user_id FROM crm_team_members WHERE id = ?", [mid]))[0];
    await run("UPDATE crm_team_members SET status = 'inactive' WHERE id = ?", [mid]);
    if (m?.user_id) await run("DELETE FROM sessions WHERE user_id = ?", [m.user_id]);
  }
  back(mid ? `/admin/crm/team/${mid}` : "/admin/crm/team", "msg=" + encodeURIComponent("Login disabled. Set the member back to Active to allow login again."));
}

// ---------------- team messages + admin notices ----------------
// Admin <-> one member thread; notices go to every team member.
// A member's member_id always comes from the session, never from the form.
export async function sendCrmMessage(fd: FormData) {
  const access = await requireCrm();
  const body = t(fd, "body", 3000);
  const memberId = access.isAdmin ? id(fd, "member_id") : (access.memberId ?? 0);
  const thread = access.isAdmin && memberId ? `/admin/crm/messages?member=${memberId}` : "/admin/crm/messages";
  if (!memberId) err("/admin/crm/messages", "Choose a team member first.");
  if (!body) err(thread, "Message likho age.");
  const schema = await ensureMessageSchema();
  if (!schema.ok) err(thread, `Message system setup failed: ${schema.error ?? "database cannot be updated"}.`);
  if (access.isAdmin) {
    const m = (await query<{ id: number }>("SELECT id FROM crm_team_members WHERE id = ?", [memberId]))[0];
    if (!m) err("/admin/crm/messages", "Team member not found.");
  }
  await run(
    `INSERT INTO crm_messages (member_id, sender, body, read_by_admin_at, read_by_member_at)
     VALUES (?, ?, ?, ${access.isAdmin ? "NOW(), NULL" : "NULL, NOW()"})`,
    [memberId, access.isAdmin ? "admin" : "member", body]
  );
  revalidatePath("/admin/crm", "layout");
  redirect(thread);
}
export async function sendNotice(fd: FormData) {
  const access = await requireCrm();
  if (!access.isAdmin) err("/admin/crm/messages", "Notice sudhu admin dite parbe.");
  const title = t(fd, "title", 160);
  const body = t(fd, "body", 5000);
  if (!title || !body) err("/admin/crm/messages", "Notice er title ar lekha dutoi dao.");
  const schema = await ensureMessageSchema();
  if (!schema.ok) err("/admin/crm/messages", `Notice system setup failed: ${schema.error ?? "database cannot be updated"}.`);
  await run("INSERT INTO crm_notices (title, body, created_by) VALUES (?, ?, ?)", [title, body, access.user.id]);
  back("/admin/crm/messages", "msg=" + encodeURIComponent("Notice pathano hoyeche — sob team member dekhte parbe."));
}
export async function deleteNotice(fd: FormData) {
  await requireAdmin();
  const schema = await ensureMessageSchema();
  if (schema.ok) await run("DELETE FROM crm_notices WHERE id = ?", [id(fd)]);
  back("/admin/crm/messages", "msg=" + encodeURIComponent("Notice delete hoyeche."));
}
export async function markNoticeRead(fd: FormData) {
  const access = await requireCrm();
  if (!access.isAdmin && access.memberId) {
    const schema = await ensureMessageSchema();
    if (schema.ok)
      await run("INSERT IGNORE INTO crm_notice_reads (notice_id, member_id) VALUES (?, ?)",
        [id(fd, "notice_id"), access.memberId]);
  }
  back("/admin/crm/messages");
}
