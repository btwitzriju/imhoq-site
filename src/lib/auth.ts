import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { query, run } from "./db";

const COOKIE = "imhoq_session";
const DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type User = { id: number; email: string; full_name: string; phone: string | null; role: "student" | "client" | "admin" | "team"; student_no: string | null; avatar_path: string | null };

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const checkPassword = (p: string, h: string) => bcrypt.compare(p, h);

// Best-effort limiter (kept in memory of this server process).
const hits = new Map<string, number[]>();
export function tooManyAttempts(key: string, max: number, windowMs = 15 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}

export async function createSession(userId: number, days: number = DAYS) {
  const token = randomBytes(32).toString("hex");
  await run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))", [sha(token), userId, days]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: days * 86400 });
}

export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await run("DELETE FROM sessions WHERE id = ?", [sha(t)]);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  try {
    const t = (await cookies()).get(COOKIE)?.value;
    if (!t) return null;
    const rows = await query<User>(
      "SELECT u.id, u.email, u.full_name, u.phone, u.role, u.student_no, u.avatar_path FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP()",
      [sha(t)]
    );
    return rows[0] ?? null;
  } catch {
    return null; // database not reachable yet
  }
}

export async function requireAdmin() {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/dreamcatcher/login");
  return u;
}
