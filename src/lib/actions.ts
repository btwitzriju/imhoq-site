"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createHash, randomBytes } from "crypto";
import { query, run } from "./db";
import { hashPassword, checkPassword, createSession, destroySession, currentUser, requireAdmin, tooManyAttempts } from "./auth";
import { sendMail } from "./mail";
import { sessions, courses as courseData, services, portfolio, site } from "./site";
import { getSettings } from "./settings";
import { getSession } from "./data";
import { notifyAdmin, notifyUser } from "./notify";

export type FormState = { ok: boolean; message: string } | null;

const text = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const phoneOk = (p: string) => /^[+]?[0-9 ()-]{7,18}$/.test(p);
const fail = (message: string): FormState => ({ ok: false, message });
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
async function ip() { return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"; }

// ---------- leads (popup, contact form) ----------
export async function saveLead(_p: FormState, fd: FormData): Promise<FormState> {
  if (text(fd, "website")) return { ok: true, message: "Thank you!" }; // hidden spam trap
  const name = text(fd, "name", 120), email = text(fd, "email", 190).toLowerCase(), phone = text(fd, "phone", 20);
  if (name.length < 2) return fail("Please enter your name.");
  if (!emailOk(email)) return fail("Please enter a valid email.");
  if (!phoneOk(phone)) return fail("Please enter a valid phone number.");
  if (tooManyAttempts("lead:" + (await ip()), 6)) return fail("Too many requests. Please try again later.");
  try {
    await run("INSERT INTO leads (name, email, phone, source, interest, message) VALUES (?, ?, ?, ?, ?, ?)", [name, email, phone, text(fd, "source", 30) || "popup", text(fd, "interest", 120) || null, text(fd, "message", 1000) || null]);
  } catch (e) {
    console.error(e);
    return fail(`Sorry, we could not save your details. Please call ${(await getSettings()).phone}.`);
  }
  await notifyAdmin(`New ${text(fd, "source", 30) || "popup"} lead: ${name}`, `Name: ${name}\nPhone: ${phone}\nEmail: ${email}\nInterest: ${text(fd, "interest", 120) || "-"}\nMessage: ${text(fd, "message", 1000) || "-"}\n\nOpen the admin panel to follow up.`);
  await notifyUser(email, "We received your details", `Hello ${name},\n\nThank you for contacting us. We received your details and will call or message you on ${phone} soon.`);
  return { ok: true, message: "Thank you! I will contact you soon." };
}

// ---------- accounts ----------
export async function register(_p: FormState, fd: FormData): Promise<FormState> {
  const name = text(fd, "name", 120), email = text(fd, "email", 190).toLowerCase(), phone = text(fd, "phone", 20);
  const password = String(fd.get("password") ?? "");
  const role = text(fd, "role", 10) === "client" ? "client" : "student";
  if (name.length < 2) return fail("Please enter your name.");
  if (!emailOk(email)) return fail("Please enter a valid email.");
  if (!phoneOk(phone)) return fail("Please enter a valid phone number.");
  if (password.length < 8) return fail("Password must be at least 8 characters.");
  if (!fd.get("agree")) return fail("Please accept the Privacy Policy and Terms to continue.");
  if (tooManyAttempts("reg:" + (await ip()), 8)) return fail("Too many attempts. Please try again later.");
  try {
    const exists = await query<{ id: number }>("SELECT id FROM users WHERE email = ?", [email]);
    if (exists.length) return fail("This email is already registered. Please log in.");
    const res = await run("INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, ?)", [email, await hashPassword(password), name, phone, role]);
    if (role === "student") await run("UPDATE users SET student_no = CONCAT('DCS-', 1000 + id) WHERE id = ?", [res.insertId]);
    await createSession(res.insertId);
  } catch (e) {
    console.error(e);
    return fail("Sorry, registration failed. Please try again.");
  }
  redirect(role === "client" ? "/client" : "/dreamcatcher/account");
}

export async function login(_p: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email", 190).toLowerCase(), password = String(fd.get("password") ?? "");
  if (tooManyAttempts("login:" + (await ip()) + email, 10)) return fail("Too many attempts. Please wait 15 minutes.");
  let ok = false;
  let target = "/dreamcatcher/account";
  try {
    const u = (await query<{ id: number; password_hash: string; role: string }>("SELECT id, password_hash, role FROM users WHERE email = ?", [email]))[0];
    if (u && (await checkPassword(password, u.password_hash))) {
      await createSession(u.id, u.role === "admin" || u.role === "team" ? 1 : 30); // CRM login: 1 day; students/clients: 30 days
      ok = true;
      target = u.role === "admin" ? "/admin/crm" : u.role === "team" ? "/admin/crm" : u.role === "client" ? "/client" : "/dreamcatcher/account";
      const next = text(fd, "next", 200);
      if ((u.role === "admin" || u.role === "team") && next.startsWith("/admin/crm") && !next.startsWith("//")) target = next;
    }
  } catch (e) {
    console.error(e);
    return fail("Sorry, something went wrong. Please try again.");
  }
  if (!ok) return fail("Wrong email or password.");
  redirect(target);
}

export async function logout() {
  await destroySession();
  redirect("/");
}

// CRM log out lands back on the CRM login page, not the website.
export async function logoutCrm() {
  await destroySession();
  redirect("/dreamcatcher/login?next=/admin/crm");
}

export async function forgotPassword(_p: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email", 190).toLowerCase();
  if (!emailOk(email)) return fail("Please enter a valid email.");
  if (tooManyAttempts("forgot:" + (await ip()), 5)) return fail("Too many requests. Please try again later.");
  try {
    const u = (await query<{ id: number }>("SELECT id FROM users WHERE email = ?", [email]))[0];
    if (u) {
      const token = randomBytes(32).toString("hex");
      await run("DELETE FROM password_resets WHERE user_id = ?", [u.id]);
      await run("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))", [u.id, sha(token)]);
      const base = process.env.SITE_URL ?? "https://imhoq.com";
      await sendMail(email, "Reset your Dreamcatcher password", `Hello,\n\nUse this link to set a new password (valid for 1 hour):\n${base}/dreamcatcher/reset?token=${token}\n\nIf you did not ask for this, you can ignore this email.\n\nDreamcatcher Academy`);
    }
  } catch (e) {
    console.error(e);
  }
  return { ok: true, message: "If this email is registered, a reset link has been sent. Please check your inbox and spam folder." };
}

export async function resetPassword(_p: FormState, fd: FormData): Promise<FormState> {
  const token = text(fd, "token", 100), password = String(fd.get("password") ?? "");
  if (password.length < 8) return fail("Password must be at least 8 characters.");
  let done = false;
  try {
    const r = (await query<{ id: number; user_id: number }>("SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()", [sha(token)]))[0];
    if (r) {
      await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(password), r.user_id]);
      await run("UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE id = ?", [r.id]);
      await run("DELETE FROM sessions WHERE user_id = ?", [r.user_id]);
      done = true;
    }
  } catch (e) {
    console.error(e);
    return fail("Something went wrong. Please try again.");
  }
  if (!done) return fail("This link is invalid or has expired. Please ask for a new one.");
  redirect("/dreamcatcher/login?reset=1");
}

// ---------- UPI payments ----------
export async function submitPayment(_p: FormState, fd: FormData): Promise<FormState> {
  const kind = text(fd, "kind", 10), slug = text(fd, "slug", 80), name = text(fd, "name", 120), phone = text(fd, "phone", 20), utr = text(fd, "utr", 40), mailTyped = text(fd, "email", 190).toLowerCase();
  if (kind !== "course" && kind !== "session") return fail("Invalid request.");
  if (name.length < 2) return fail("Please enter your name.");
  if (!phoneOk(phone)) return fail("Please enter a valid phone number.");
  if (!/^[A-Za-z0-9]{8,30}$/.test(utr)) return fail("Please enter the UPI transaction ID (letters and numbers only).");
  if (mailTyped && !emailOk(mailTyped)) return fail("Please enter a valid email, or leave it empty.");
  if (tooManyAttempts("pay:" + (await ip()), 6)) return fail("Too many attempts. Please try again later.");
  const user = await currentUser();
  const payerEmail = user?.email ?? (mailTyped || null);
  let title = "", amount = 0;
  try {
    let courseId: number | null = null;
    if (kind === "course") {
      if (!user) return fail("Please register or log in first, so we can enrol your account.");
      const c = (await query<{ id: number; title: string; price_inr: number }>("SELECT id, title, price_inr FROM courses WHERE slug = ? AND is_published = 1", [slug]))[0];
      if (!c) return fail("Course not found. Please contact us.");
      title = c.title; amount = c.price_inr; courseId = c.id;
    } else {
      const s = await getSession(slug);
      if (!s || s.priceInr == null) return fail("Session not found.");
      title = s.title; amount = s.priceInr;
    }
    await run("INSERT INTO payment_submissions (kind, item_title, course_id, user_id, amount_inr, payer_name, payer_phone, payer_email, utr) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [kind, title, courseId, user?.id ?? null, amount, name, phone, payerEmail, utr]);
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return fail("This transaction ID was already submitted.");
    console.error(e);
    return fail(`Sorry, we could not save this. Please send the screenshot on WhatsApp (${(await getSettings()).phone}).`);
  }
  await notifyAdmin(`Payment waiting: ${title} Rs ${amount}`, `${name} (${phone}) says they paid Rs ${amount} for ${title}.\nUPI transaction ID: ${utr}\n\nCheck your bank or UPI app, then approve it in the admin panel.`);
  await notifyUser(payerEmail, "We received your payment details", `Hello ${name},\n\nWe received your payment details for ${title} (Rs ${amount}, transaction ID ${utr}). We will confirm after checking the payment.`);
  return { ok: true, message: "Thank you! We will confirm your booking after checking the payment." };
}

// ---------- admin ----------
export async function reviewPayment(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id")), approve = fd.get("decision") === "approve";
  const p = (await query<{ kind: string; course_id: number | null; user_id: number | null; status: string; item_title: string; payer_name: string; payer_email: string | null }>("SELECT kind, course_id, user_id, status, item_title, payer_name, payer_email FROM payment_submissions WHERE id = ?", [id]))[0];
  if (!p || p.status !== "pending") return;
  await run("UPDATE payment_submissions SET status = ?, reviewed_at = UTC_TIMESTAMP() WHERE id = ?", [approve ? "verified" : "rejected", id]);
  if (approve && p.kind === "course" && p.course_id && p.user_id) {
    await run("INSERT INTO enrollments (user_id, course_id, source) VALUES (?, ?, 'payment') ON DUPLICATE KEY UPDATE status = 'active'", [p.user_id, p.course_id]);
  }
  const s = await getSettings();
  if (approve) {
    const next = p.kind === "course" ? "Your course access is now open. Log in to your student account to see your lessons and class schedule." : s.booking_link ? `Please choose your session time here: ${s.booking_link}` : "We will call or message you on WhatsApp soon to fix the session time.";
    await notifyUser(p.payer_email, `Payment confirmed: ${p.item_title}`, `Hello ${p.payer_name},\n\nYour payment for ${p.item_title} is confirmed.\n${next}`);
  } else {
    await notifyUser(p.payer_email, `Payment could not be confirmed: ${p.item_title}`, `Hello ${p.payer_name},\n\nWe could not match your payment for ${p.item_title}. Please check the transaction ID and contact us on ${s.phone}.`);
  }
  revalidatePath("/admin");
}

export async function setLeadStatus(fd: FormData) {
  await requireAdmin();
  const status = String(fd.get("status"));
  if (!["new", "contacted", "interested", "meeting", "proposal_sent", "negotiation", "won", "lost"].includes(status)) return;
  await run("UPDATE leads SET status = ?, notes = ? WHERE id = ?", [status, text(fd, "notes", 1000) || null, Number(fd.get("id"))]);
  revalidatePath("/admin");
}
export async function deleteLead(fd: FormData) {
  await requireAdmin();
  await run("DELETE FROM leads WHERE id = ?", [Number(fd.get("id"))]);
  revalidatePath("/admin");
}

// Copies the starter courses, services, session tiers and projects into the database (only into empty tables).
export async function seedStarter() {
  await requireAdmin();
  const count = async (t: string) => (await query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))[0].n;
  if ((await count("courses")) === 0) {
    for (const [i, c] of courseData.entries()) {
      await run("INSERT INTO courses (slug, title, category, summary, description, level, mode, language, schedule_text, duration_days, price_inr, what_you_learn, requirements, who_for, syllabus, is_published, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)",
        [c.slug, c.title, c.title, c.summary, c.description, c.level, c.mode, c.language, c.schedule, c.durationDays, c.priceInr, JSON.stringify(c.learn), JSON.stringify(c.requirements), JSON.stringify(c.whoFor), c.syllabus.map((m, j) => `Module ${j + 1}: ${m}`).join("\n"), (i + 1) * 10]);
    }
  }
  if ((await count("services")) === 0) {
    for (const [i, s] of services.entries()) {
      await run("INSERT INTO services (slug, title, summary, details, includes, who_for, is_published, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)", [s.slug, s.title, s.blurb, s.details, JSON.stringify(s.includes), JSON.stringify(s.whoFor), (i + 1) * 10]);
    }
  }
  if ((await count("session_tiers")) === 0) {
    for (const [i, s] of sessions.entries()) {
      await run("INSERT INTO session_tiers (title, duration_label, description, features, price_inr, is_active, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)", [s.title, s.duration, s.description, JSON.stringify(s.features), s.priceInr, (i + 1) * 10]);
    }
  }
  if ((await count("portfolio_projects")) === 0) {
    for (const [i, p] of portfolio.entries()) {
      await run("INSERT INTO portfolio_projects (slug, title, category, kind, summary, problem, solution, tools, deliverables, is_published, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)", [p.slug, p.title, p.category, p.kind, p.summary, p.problem, p.solution, JSON.stringify(p.tools), JSON.stringify(p.deliverables), (i + 1) * 10]);
    }
  }
  const settings: [string, string, string, string][] = [
    ["phone", site.phone, "Phone", "Contact"], ["email", site.email, "Email", "Contact"], ["whatsapp_number", site.whatsapp, "WhatsApp number (with country code)", "Contact"],
    ["whatsapp_group_link", "", "WhatsApp group link", "Contact"], ["facebook_url", site.facebook, "Facebook link", "Social"],
    ["upi_id", site.upiId, "UPI ID for payments", "Payment"], ["signer_name", "Imdadul Hoque Riju", "Certificate signer name", "Certificate"],
    ["signer_title", "Dreamcatcher Academy", "Certificate signer title", "Certificate"], ["popup_enabled", "true", "Show popup on first visit", "Popup"],
  ];
  for (const [k, v, l, s] of settings) await run("INSERT IGNORE INTO site_settings (setting_key, setting_value, label, section) VALUES (?, ?, ?, ?)", [k, v, l, s]);
  revalidatePath("/admin");
}
