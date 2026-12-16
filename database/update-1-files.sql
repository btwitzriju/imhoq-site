-- Update 1: file storage inside MySQL. Run once in phpMyAdmin > SQL tab.
-- It drops and recreates `files`; this is safe because nothing has used the table yet.
DROP TABLE IF EXISTS files;
CREATE TABLE files (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(200) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  data MEDIUMBLOB NOT NULL,
  purpose VARCHAR(40) NOT NULL DEFAULT 'general',
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  uploaded_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_purpose (purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
