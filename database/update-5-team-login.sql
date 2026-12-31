-- Team-member CRM logins with limited permissions.
-- The app runs these automatically (idempotent) when the admin opens
-- CRM > Team, if the DB user has ALTER rights. Run manually in phpMyAdmin
-- only if the Team page shows a setup error. Backup first.
ALTER TABLE users MODIFY role ENUM('student','client','admin','team') NOT NULL DEFAULT 'student';
ALTER TABLE crm_team_members ADD COLUMN user_id INT UNSIGNED NULL;
ALTER TABLE crm_team_members ADD COLUMN permissions VARCHAR(255) NULL;
