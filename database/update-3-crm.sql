-- Update 3: CRM (leads pipeline, customers, quotations, invoices, payments,
-- projects, renewals, follow-ups, team). Run once in phpMyAdmin > SQL tab.
-- Safe to re-run the CREATE TABLE parts; the ALTER TABLE parts for `leads`
-- will error if run twice (columns already exist) -- that is expected, ignore
-- those errors on a second run. Take a database backup first.
SET NAMES utf8mb4;

-- Team first: leads/projects/follow-ups reference team members.
CREATE TABLE IF NOT EXISTS crm_team_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(80) NOT NULL DEFAULT 'Team member',
  phone VARCHAR(20) NULL, email VARCHAR(190) NULL,
  joined_on DATE NULL,
  pay_type ENUM('monthly','per_project') NOT NULL DEFAULT 'monthly',
  pay_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL, -- optional link to an existing client login (users.role='client')
  name VARCHAR(120) NOT NULL,
  business_name VARCHAR(160) NULL,
  phone VARCHAR(20) NULL, email VARCHAR(190) NULL,
  address TEXT NULL, city VARCHAR(80) NULL,
  gst_number VARCHAR(20) NULL,
  website VARCHAR(255) NULL, facebook_page VARCHAR(255) NULL,
  tags VARCHAR(255) NULL, notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_crm_customers_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Extend the existing website leads table into the CRM pipeline.
-- Website enquiry/popup leads already land here, so they appear in the CRM.
ALTER TABLE leads
  ADD COLUMN business_name VARCHAR(160) NULL,
  ADD COLUMN budget DECIMAL(12,2) NULL,
  ADD COLUMN score ENUM('hot','warm','cold') NOT NULL DEFAULT 'warm',
  ADD COLUMN lost_reason VARCHAR(120) NULL,
  ADD COLUMN next_followup_on DATE NULL,
  ADD COLUMN assigned_to INT UNSIGNED NULL,
  ADD COLUMN customer_id INT UNSIGNED NULL,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ADD CONSTRAINT fk_leads_assignee FOREIGN KEY (assigned_to) REFERENCES crm_team_members(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_leads_customer FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE SET NULL;

-- Widen the status enum, map old values, then keep the full pipeline.
ALTER TABLE leads MODIFY status ENUM('new','contacted','interested','meeting','proposal_sent','negotiation','won','lost','converted','closed') NOT NULL DEFAULT 'new';
UPDATE leads SET status = 'won' WHERE status = 'converted';
UPDATE leads SET status = 'lost' WHERE status = 'closed';
ALTER TABLE leads MODIFY status ENUM('new','contacted','interested','meeting','proposal_sent','negotiation','won','lost') NOT NULL DEFAULT 'new';

CREATE TABLE IF NOT EXISTS crm_quotations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quote_no VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NULL,
  lead_id INT UNSIGNED NULL,
  issue_date DATE NOT NULL,
  valid_until DATE NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('draft','sent','accepted','rejected','expired') NOT NULL DEFAULT 'draft',
  terms TEXT NULL, notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE SET NULL,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_quotation_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quotation_id INT UNSIGNED NOT NULL,
  service_name VARCHAR(160) NOT NULL, description VARCHAR(255) NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
  rate DECIMAL(12,2) NOT NULL DEFAULT 0,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (quotation_id) REFERENCES crm_quotations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_invoices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_no VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  quotation_id INT UNSIGNED NULL,
  issue_date DATE NOT NULL,
  due_date DATE NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  is_recurring TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('draft','sent','cancelled') NOT NULL DEFAULT 'sent',
  terms TEXT NULL, notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE CASCADE,
  FOREIGN KEY (quotation_id) REFERENCES crm_quotations(id) ON DELETE SET NULL,
  INDEX idx_crm_invoices_due (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_invoice_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  service_name VARCHAR(160) NOT NULL, description VARCHAR(255) NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
  rate DECIMAL(12,2) NOT NULL DEFAULT 0,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES crm_invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  paid_on DATE NOT NULL,
  method ENUM('upi','bank','cash','card','online','other') NOT NULL DEFAULT 'upi',
  transaction_id VARCHAR(60) NULL, notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES crm_invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE CASCADE,
  INDEX idx_crm_payments_date (paid_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NULL,
  name VARCHAR(160) NOT NULL,
  service VARCHAR(120) NULL,
  status ENUM('not_started','in_progress','waiting_client','review','completed','on_hold') NOT NULL DEFAULT 'not_started',
  start_on DATE NULL, deadline DATE NULL,
  value DECIMAL(12,2) NOT NULL DEFAULT 0,
  assigned_to INT UNSIGNED NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_to) REFERENCES crm_team_members(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_project_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  is_done TINYINT(1) NOT NULL DEFAULT 0,
  due_on DATE NULL,
  FOREIGN KEY (project_id) REFERENCES crm_projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_renewals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NULL,
  service_name VARCHAR(160) NOT NULL,
  start_on DATE NULL, expiry_on DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('active','renewed','cancelled') NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE SET NULL,
  INDEX idx_crm_renewals_expiry (expiry_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_followups (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lead_id INT UNSIGNED NULL,
  customer_id INT UNSIGNED NULL,
  type ENUM('call','whatsapp','meeting','payment','proposal','other') NOT NULL DEFAULT 'call',
  due_on DATE NOT NULL,
  status ENUM('pending','done') NOT NULL DEFAULT 'pending',
  assigned_to INT UNSIGNED NULL,
  notes TEXT NULL, result_note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES crm_team_members(id) ON DELETE SET NULL,
  INDEX idx_crm_followups_due (due_on, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_team_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  assigned_to INT UNSIGNED NULL,
  customer_id INT UNSIGNED NULL,
  project_id INT UNSIGNED NULL,
  priority ENUM('low','normal','high') NOT NULL DEFAULT 'normal',
  status ENUM('todo','in_progress','done','blocked') NOT NULL DEFAULT 'todo',
  due_on DATE NULL, notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_to) REFERENCES crm_team_members(id) ON DELETE SET NULL,
  FOREIGN KEY (customer_id) REFERENCES crm_customers(id) ON DELETE SET NULL,
  FOREIGN KEY (project_id) REFERENCES crm_projects(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS crm_team_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id INT UNSIGNED NOT NULL,
  period_label VARCHAR(40) NOT NULL, -- e.g. 2026-12 or a project name
  amount DECIMAL(12,2) NOT NULL,
  paid_on DATE NOT NULL,
  method ENUM('upi','bank','cash','other') NOT NULL DEFAULT 'upi',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (member_id) REFERENCES crm_team_members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
