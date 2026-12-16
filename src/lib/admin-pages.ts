"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { run } from "./db";
import { requireAdmin } from "./auth";
import { PAGE_SLUGS } from "./pages";

const valid = (slug: string) => PAGE_SLUGS.some(([s]) => s === slug);

export async function savePage(fd: FormData) {
  await requireAdmin();
  const slug = String(fd.get("slug") ?? "");
  if (!valid(slug)) redirect("/admin/pages");
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").replace(/\r/g, "").trim().slice(0, 60000);
  if (!title || !body) redirect(`/admin/pages/${slug}?err=${encodeURIComponent("Title and text are required.")}`);
  await run("INSERT INTO policy_pages (slug, title, body) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), body = VALUES(body)", [slug, title, body]);
  revalidatePath("/", "layout");
  redirect(`/admin/pages/${slug}?saved=1`);
}

// Goes back to the built-in text.
export async function resetPage(fd: FormData) {
  await requireAdmin();
  const slug = String(fd.get("slug") ?? "");
  if (valid(slug)) await run("DELETE FROM policy_pages WHERE slug = ?", [slug]);
  revalidatePath("/", "layout");
  redirect(`/admin/pages/${slug}?saved=1`);
}
