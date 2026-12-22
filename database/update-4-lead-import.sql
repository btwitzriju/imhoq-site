-- Lead CSV import: source now stores e.g. "Google Business - Canning-I/Canning Bazar",
-- which is longer than the original VARCHAR(30). Run once in phpMyAdmin (backup first).
ALTER TABLE leads MODIFY source VARCHAR(120) NOT NULL DEFAULT 'popup';
