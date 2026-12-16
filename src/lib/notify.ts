import { sendMail } from "./mail";
import { getSettings } from "./settings";

// Emails must never break a form. Errors are logged and the page carries on.
async function safe(to: string, subject: string, text: string) {
  if (!to) return;
  try {
    await Promise.race([sendMail(to, subject, text), new Promise<boolean>((r) => setTimeout(() => r(false), 8000))]);
  } catch (e) {
    console.error("mail", subject, e);
  }
}
export async function notifyAdmin(subject: string, text: string) {
  const s = await getSettings();
  await safe(s.notify_email, `[ImHoq] ${subject}`, text);
}
export async function notifyUser(to: string | null | undefined, subject: string, text: string) {
  if (!to) return;
  const s = await getSettings();
  await safe(to, subject, `${text}\n\nImHoq / Dreamcatcher Academy\nPhone: ${s.phone}\nEmail: ${s.email}`);
}
