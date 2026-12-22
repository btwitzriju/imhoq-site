"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, run } from "./db";
import { requireAdmin } from "./auth";
import { FIELDS, type Field } from "./settings";
import { saveUpload, deleteFileByUrl } from "./files";

const checks: Partial<Record<Field["type"], [RegExp, string]>> = {
  phone: [/^[+]?[0-9 ()-]{7,18}$/, "enter a valid phone number"],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "enter a valid email"],
  url: [/^https?:\/\/\S+$/i, "link must start with http:// or https://"],
  digits: [/^[0-9]{10,15}$/, "use digits only, with country code (for example 919883681819)"],
  upi: [/^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$/, "enter a valid UPI ID like name@bank"],
};

async function put(f: Field, value: string) {
  await run(
    "INSERT INTO site_settings (setting_key, setting_value, label, section) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), label = VALUES(label), section = VALUES(section)",
    [f.key, value, f.label.slice(0, 200), f.section]
  );
}

export async function saveSettings(fd: FormData) {
  const admin = await requireAdmin();
  const errors: string[] = [];
  const rows = await query<{ setting_key: string; setting_value: string }>("SELECT setting_key, setting_value FROM site_settings");
  const current = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));

  for (const f of FIELDS) {
    try {
      if (f.type === "image") {
        const file = fd.get("file__" + f.key);
        const old = current[f.key] ?? "";
        let val: string;
        if (file instanceof File && file.size > 0) {
          const r = await saveUpload(file, "site", admin.id, { imageOnly: true });
          if ("error" in r) { errors.push(`${f.label}: ${r.error}`); continue; }
          val = `/files/${r.id}`;
        } else if (fd.get("clear__" + f.key)) {
          val = "";
        } else continue;
        await put(f, val);
        if (old && old !== val) await deleteFileByUrl(old);
        continue;
      }
      if (f.type === "toggle") { await put(f, fd.get(f.key) ? "true" : "false"); continue; }
      let val = String(fd.get(f.key) ?? "").replace(/\r/g, "").trim().slice(0, f.max ?? (f.type === "textarea" ? 600 : 300));
      if (f.type === "digits") val = val.replace(/[\s+()-]/g, "");
      const chk = checks[f.type];
      if (val && chk && !chk[0].test(val)) { errors.push(`${f.label}: ${chk[1]}.`); continue; }
      await put(f, val);
    } catch (e) {
      console.error("saveSettings", f.key, e);
      errors.push(`${f.label}: could not be saved.`);
    }
  }
  revalidatePath("/", "layout");
  const back = fd.get("return_to") === "/admin/crm/settings" ? "/admin/crm/settings" : "/admin/settings";
  redirect(errors.length ? `${back}?err=${encodeURIComponent(errors.join(" | "))}` : `${back}?saved=1`);
}
