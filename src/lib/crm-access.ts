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

// --- team messaging + admin notices (self-migrating, failure-tolerant) ---
let messageSchemaPromise: Promise<{ ok: boolean; error?: string }> | null = null;
export function ensureMessageSchema() {
  messageSchemaPromise ??= (async () => {
    try {
      const tables = await query<{ TABLE_NAME: string }>(
        `SELECT TABLE_NAME FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME IN ('crm_messages', 'crm_notices', 'crm_notice_reads')`
      );
      const have = new Set(tables.map((t) => t.TABLE_NAME));
      if (!have.has("crm_messages"))
        await run(`CREATE TABLE crm_messages (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          member_id INT UNSIGNED NOT NULL,
          sender ENUM('admin','member') NOT NULL,
          body TEXT NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          read_by_admin_at DATETIME NULL,
          read_by_member_at DATETIME NULL,
          INDEX idx_crm_messages_member (member_id, id),
          CONSTRAINT fk_crm_messages_member FOREIGN KEY (member_id)
            REFERENCES crm_team_members(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      if (!have.has("crm_notices"))
        await run(`CREATE TABLE crm_notices (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(160) NOT NULL,
          body TEXT NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          created_by INT UNSIGNED NULL,
          INDEX idx_crm_notices_created (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      if (!have.has("crm_notice_reads"))
        await run(`CREATE TABLE crm_notice_reads (
          notice_id INT UNSIGNED NOT NULL,
          member_id INT UNSIGNED NOT NULL,
          read_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (notice_id, member_id),
          CONSTRAINT fk_crm_notice_reads_notice FOREIGN KEY (notice_id)
            REFERENCES crm_notices(id) ON DELETE CASCADE,
          CONSTRAINT fk_crm_notice_reads_member FOREIGN KEY (member_id)
            REFERENCES crm_team_members(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      return { ok: true };
    } catch (e) {
      messageSchemaPromise = null; // retry on next visit
      return { ok: false, error: e instanceof Error ? e.message : "message tables setup failed" };
    }
  })();
  return messageSchemaPromise;
}

// Unread count for the Messages nav badge. Tables may not exist yet -> 0.
export async function messagesUnread(access: CrmAccess): Promise<number> {
  try {
    if (access.isAdmin) {
      const r = await query<{ v: number }>(
        "SELECT COUNT(*) AS v FROM crm_messages WHERE sender = 'member' AND read_by_admin_at IS NULL");
      return Number(r[0]?.v ?? 0) || 0;
    }
    if (!access.memberId) return 0;
    const r = await query<{ v: number }>(
      `SELECT
         (SELECT COUNT(*) FROM crm_messages
           WHERE member_id = ? AND sender = 'admin' AND read_by_member_at IS NULL)
         + (SELECT COUNT(*) FROM crm_notices n
             WHERE NOT EXISTS (SELECT 1 FROM crm_notice_reads r
                               WHERE r.notice_id = n.id AND r.member_id = ?)) AS v`,
      [access.memberId, access.memberId]);
    return Number(r[0]?.v ?? 0) || 0;
  } catch {
    return 0;
  }
}
