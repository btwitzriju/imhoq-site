import { redirect } from "next/navigation";
import { currentUser, type User } from "./auth";
import { query, run } from "./db";

// Team-member logins with limited CRM permissions.
// Admin passes everything. A team user (users.role='team') must be linked
// from an ACTIVE crm_team_members row; its `permissions` column is a comma
// list of the modules below. Settings / Team / Students / website admin and
// all delete actions stay admin-only regardless of permissions.
export const CRM_PERMISSIONS = [
  "leads", "customers", "quotations", "invoices",
  "projects", "followups", "renewals", "reports",
] as const;
export type CrmPermission = (typeof CRM_PERMISSIONS)[number];
export const DEFAULT_TEAM_PERMISSIONS: CrmPermission[] = ["leads", "followups", "projects"];

export const parsePermissions = (raw: string | null | undefined): CrmPermission[] =>
  (raw ?? "").split(",").map((s) => s.trim())
    .filter((s): s is CrmPermission => (CRM_PERMISSIONS as readonly string[]).includes(s));

// --- self-migrating schema (idempotent, failure-tolerant) ---
// Triggered only from admin-only paths (team page / team login action).
// Cached per process; a failure is reported, never thrown into the CRM.
let schemaPromise: Promise<{ ok: boolean; error?: string }> | null = null;
export function ensureTeamSchema() {
  schemaPromise ??= (async () => {
    try {
      const cols = await query<{ COLUMN_NAME: string; COLUMN_TYPE: string }>(
        `SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND (
           (TABLE_NAME = 'users' AND COLUMN_NAME = 'role') OR
           (TABLE_NAME = 'crm_team_members' AND COLUMN_NAME IN ('user_id', 'permissions')))`
      );
      const roleType = cols.find((c) => c.COLUMN_NAME === "role")?.COLUMN_TYPE ?? "";
      if (!roleType.includes("'team'"))
        await run("ALTER TABLE users MODIFY role ENUM('student','client','admin','team') NOT NULL DEFAULT 'student'");
      const have = new Set(cols.map((c) => c.COLUMN_NAME));
      if (!have.has("user_id"))
        await run("ALTER TABLE crm_team_members ADD COLUMN user_id INT UNSIGNED NULL");
      if (!have.has("permissions"))
        await run("ALTER TABLE crm_team_members ADD COLUMN permissions VARCHAR(255) NULL");
      return { ok: true };
    } catch (e) {
      schemaPromise = null; // allow a retry on the next admin visit
      return { ok: false, error: e instanceof Error ? e.message : "schema update failed" };
    }
  })();
  return schemaPromise;
}

export type CrmAccess = {
  user: User;
  isAdmin: boolean;
  memberId: number | null;
  permissions: CrmPermission[];
  can: (p: CrmPermission) => boolean;
};

export async function crmAccess(): Promise<CrmAccess | null> {
  const user = await currentUser();
  if (!user) return null;
  if (user.role === "admin")
    return { user, isAdmin: true, memberId: null, permissions: [...CRM_PERMISSIONS], can: () => true };
  if (user.role !== "team") return null;
  try {
    const m = (await query<{ id: number; status: string; permissions: string | null }>(
      "SELECT id, status, permissions FROM crm_team_members WHERE user_id = ? LIMIT 1", [user.id]
    ))[0];
    if (!m || m.status !== "active") return null; // inactive / unlinked = blocked
    const permissions = parsePermissions(m.permissions);
    return { user, isAdmin: false, memberId: m.id, permissions, can: (p) => permissions.includes(p) };
  } catch {
    return null; // schema not migrated yet -> no team access
  }
}

// Guard for CRM pages and actions. No permission = any active team login.
export async function requireCrm(permission?: CrmPermission): Promise<CrmAccess> {
  const access = await crmAccess();
  if (!access) redirect("/dreamcatcher/login?next=/admin/crm");
  if (permission && !access.can(permission))
    redirect(`/admin/crm?denied=${encodeURIComponent(permission)}`);
  return access;
}

// Guard for admin-only CRM areas (Team, Settings): team users get bounced
// back to their dashboard with a message instead of the login page.
export async function requireCrmAdmin(): Promise<CrmAccess> {
  const access = await crmAccess();
  if (!access) redirect("/dreamcatcher/login?next=/admin/crm");
  if (!access.isAdmin) redirect("/admin/crm?denied=admin");
  return access;
}
