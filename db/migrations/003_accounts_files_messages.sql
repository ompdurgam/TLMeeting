-- Accounts, sessions, uploads and queued messages

ALTER TABLE portal_users
  ADD COLUMN email VARCHAR(160) NULL,
  ADD COLUMN password_hash VARCHAR(255) NULL,
  ADD COLUMN must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0,
  ADD COLUMN locked_until DATETIME NULL,
  ADD COLUMN last_login_at DATETIME NULL;

-- What a person may act as. One officer can hold several, for example department officer and chair.
CREATE TABLE user_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parichay VARCHAR(60) NOT NULL,
  role VARCHAR(10) NOT NULL,
  office_id VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NULL,
  UNIQUE KEY uq_assignment (parichay, role, office_id, dept_id),
  CONSTRAINT fk_assign_user FOREIGN KEY (parichay) REFERENCES portal_users (parichay) ON DELETE CASCADE,
  CONSTRAINT fk_assign_office FOREIGN KEY (office_id) REFERENCES offices (id)
) ENGINE=InnoDB;

-- Only a hash of the session token is kept, so a copy of the database cannot be used to sign in
CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  parichay VARCHAR(60) NOT NULL,
  assignment_id INT NULL,
  created_at DATETIME NOT NULL,
  last_seen DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  INDEX idx_session_user (parichay),
  CONSTRAINT fk_session_user FOREIGN KEY (parichay) REFERENCES portal_users (parichay) ON DELETE CASCADE,
  CONSTRAINT fk_session_assign FOREIGN KEY (assignment_id) REFERENCES user_assignments (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE login_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  happened_at DATETIME NOT NULL,
  INDEX idx_attempt (ip, happened_at)
) ENGINE=InnoDB;

CREATE TABLE attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  action_point_id VARCHAR(30) NOT NULL,
  file_name VARCHAR(160) NOT NULL,
  mime_type VARCHAR(60) NOT NULL,
  size_bytes INT NOT NULL,
  sha256 CHAR(64) NOT NULL,
  stored_name VARCHAR(80) NOT NULL,
  uploaded_by VARCHAR(120) NOT NULL,
  uploaded_at VARCHAR(30) NOT NULL,
  INDEX idx_attachment_ap (action_point_id),
  CONSTRAINT fk_attachment_ap FOREIGN KEY (action_point_id) REFERENCES action_points (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Messages waiting for a WhatsApp, SMS or email gateway. The portal notification is sent at once.
CREATE TABLE outbox (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  channel VARCHAR(12) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'Queued',
  created_by VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_outbox (status, id)
) ENGINE=InnoDB;

ALTER TABLE notifications ADD COLUMN created_on DATE NULL;
ALTER TABLE meetings ADD COLUMN vc_link VARCHAR(300) NULL AFTER vc;
