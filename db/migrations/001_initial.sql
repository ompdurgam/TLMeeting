-- TL Meeting Portal: complete schema.
-- Every table that holds an office's records carries office_id, so one chair's data is never mixed with another's.
-- Master data lives in master_* tables, operational records in tbl_* tables.

-- ---------------------------------------------------------------------------
-- Master tables
-- ---------------------------------------------------------------------------

CREATE TABLE master_settings (
  setting_key VARCHAR(60) PRIMARY KEY,
  payload JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE master_offices (
  id VARCHAR(30) PRIMARY KEY,
  level VARCHAR(30) NOT NULL,
  designation VARCHAR(120) NOT NULL,
  officer VARCHAR(120) NOT NULL,
  jurisdiction VARCHAR(160) NOT NULL,
  org VARCHAR(160) NOT NULL,
  scope VARCHAR(200) NOT NULL,
  meeting_name VARCHAR(120) NOT NULL,
  code VARCHAR(10) NOT NULL,
  section_officer VARCHAR(120) NOT NULL,
  section_designation VARCHAR(120) NOT NULL,
  reports_to VARCHAR(120) NOT NULL,
  parichay VARCHAR(60) NOT NULL,
  venues JSON NOT NULL,
  ladder JSON NOT NULL,
  head_title VARCHAR(60) NOT NULL,
  is_state BOOLEAN NOT NULL DEFAULT FALSE,
  officers_count INT NOT NULL,
  agenda_total INT NOT NULL,
  next_meeting_no INT NOT NULL,
  last_meeting_no INT NOT NULL,
  sort_order INT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE master_departments (
  id VARCHAR(30) PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  name VARCHAR(120) NOT NULL,
  name_hi VARCHAR(160) NOT NULL DEFAULT '',
  short_name VARCHAR(60) NOT NULL,
  color_key VARCHAR(30) NOT NULL,
  hod VARCHAR(120) NOT NULL,
  -- The officer who answers for a department between meetings
  nodal_officer VARCHAR(120) NOT NULL DEFAULT '',
  performance_index INT NOT NULL,
  performance_rank INT NOT NULL,
  rank_change INT NOT NULL,
  total INT NOT NULL,
  completed INT NOT NULL,
  pending INT NOT NULL,
  overdue INT NOT NULL,
  avg_days INT NOT NULL,
  ageing JSON NOT NULL,
  sort_order INT NOT NULL,
  CONSTRAINT fk_dept_office FOREIGN KEY (office_id) REFERENCES master_offices (id)
) ENGINE=InnoDB;

CREATE TABLE master_portal_users (
  parichay VARCHAR(60) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  designation VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NULL,
  scope VARCHAR(160) NULL,
  last_sign_in VARCHAR(30) NOT NULL,
  active BOOLEAN NOT NULL,
  sort_order INT NOT NULL,
  email VARCHAR(160) NULL,
  mobile VARCHAR(20) NULL,
  password_hash VARCHAR(255) NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL
) ENGINE=InnoDB;

-- What a person may act as. One officer can hold several, for example department officer and chair.
CREATE TABLE master_user_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parichay VARCHAR(60) NOT NULL,
  role VARCHAR(10) NOT NULL,
  office_id VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NULL,
  UNIQUE KEY uq_assignment (parichay, role, office_id, dept_id),
  CONSTRAINT fk_assign_user FOREIGN KEY (parichay) REFERENCES master_portal_users (parichay) ON DELETE CASCADE,
  CONSTRAINT fk_assign_office FOREIGN KEY (office_id) REFERENCES master_offices (id)
) ENGINE=InnoDB;

CREATE TABLE master_message_templates (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  channel VARCHAR(12) NOT NULL,
  status VARCHAR(12) NOT NULL,
  body TEXT NOT NULL,
  sort_order INT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE master_time_limits (
  source VARCHAR(60) PRIMARY KEY,
  days INT NOT NULL,
  reminders VARCHAR(60) NOT NULL,
  escalate_after VARCHAR(60) NOT NULL,
  sort_order INT NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Accounts and sign-in
-- ---------------------------------------------------------------------------

-- Only a hash of the session token is kept, so a copy of the database cannot be used to sign in
CREATE TABLE tbl_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  parichay VARCHAR(60) NOT NULL,
  assignment_id INT NULL,
  created_at DATETIME NOT NULL,
  last_seen DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  INDEX idx_session_user (parichay),
  INDEX idx_session_expiry (expires_at),
  CONSTRAINT fk_session_user FOREIGN KEY (parichay) REFERENCES master_portal_users (parichay) ON DELETE CASCADE,
  CONSTRAINT fk_session_assign FOREIGN KEY (assignment_id) REFERENCES master_user_assignments (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tbl_login_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  happened_at DATETIME NOT NULL,
  INDEX idx_attempt (ip, happened_at),
  INDEX idx_attempt_time (happened_at)
) ENGINE=InnoDB;

-- Chairs authorised from Admin whose workspace is not set up yet
CREATE TABLE tbl_chair_authorisations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  designation VARCHAR(120) NOT NULL,
  officer VARCHAR(120) NOT NULL,
  level VARCHAR(30) NOT NULL,
  jurisdiction VARCHAR(160) NOT NULL,
  reports_to VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Action points
-- ---------------------------------------------------------------------------

CREATE TABLE tbl_action_points (
  id VARCHAR(30) PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  title VARCHAR(255) NOT NULL,
  officer_name VARCHAR(120) NOT NULL,
  officer_designation VARCHAR(120) NOT NULL,
  deadline DATE NOT NULL,
  status VARCHAR(40) NOT NULL,
  stage VARCHAR(40) NOT NULL,
  priority VARCHAR(10) NOT NULL,
  escalation TINYINT NOT NULL DEFAULT 0,
  meeting_no INT NOT NULL,
  meeting_date DATE NOT NULL,
  file_no VARCHAR(60) NOT NULL,
  source VARCHAR(30) NOT NULL,
  updated_on DATE NOT NULL,
  last_instruction TEXT NOT NULL,
  -- Shown on the Chair's own list and offered for the next agenda
  chair_level BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL,
  CONSTRAINT fk_ap_office FOREIGN KEY (office_id) REFERENCES master_offices (id),
  CONSTRAINT fk_ap_dept FOREIGN KEY (dept_id) REFERENCES master_departments (id),
  INDEX idx_ap_office_status (office_id, status),
  INDEX idx_ap_dept (dept_id)
) ENGINE=InnoDB;

-- A department's items on the next agenda, with what it has reported
CREATE TABLE tbl_department_items (
  action_point_id VARCHAR(30) PRIMARY KEY,
  agenda_no INT NOT NULL,
  instruction TEXT NOT NULL,
  clip VARCHAR(10) NOT NULL,
  remark TEXT NULL,
  reported BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_item_ap FOREIGN KEY (action_point_id) REFERENCES tbl_action_points (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tbl_item_updates (
  action_point_id VARCHAR(30) NOT NULL,
  is_draft BOOLEAN NOT NULL,
  status VARCHAR(40) NOT NULL,
  remark TEXT NOT NULL,
  submitted_by VARCHAR(120) NOT NULL,
  submitted_at VARCHAR(30) NOT NULL,
  via VARCHAR(10) NOT NULL,
  PRIMARY KEY (action_point_id, is_draft),
  CONSTRAINT fk_update_ap FOREIGN KEY (action_point_id) REFERENCES tbl_action_points (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tbl_extension_requests (
  id VARCHAR(30) PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  action_point_id VARCHAR(30) NOT NULL,
  title VARCHAR(255) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  current_deadline DATE NOT NULL,
  requested_deadline DATE NOT NULL,
  reason VARCHAR(255) NOT NULL,
  previous_count INT NOT NULL DEFAULT 0,
  state VARCHAR(10) NOT NULL DEFAULT 'Pending',
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_ext_ap FOREIGN KEY (action_point_id) REFERENCES tbl_action_points (id) ON DELETE CASCADE,
  INDEX idx_ext_office (office_id, state)
) ENGINE=InnoDB;

CREATE TABLE tbl_attachments (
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
  INDEX idx_attachment_office (office_id, id),
  CONSTRAINT fk_attachment_ap FOREIGN KEY (action_point_id) REFERENCES tbl_action_points (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Meetings
-- ---------------------------------------------------------------------------

CREATE TABLE tbl_meetings (
  office_id VARCHAR(30) NOT NULL,
  no INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  meeting_date DATE NOT NULL,
  meeting_time VARCHAR(10) NOT NULL,
  chair VARCHAR(120) NOT NULL,
  venue VARCHAR(120) NOT NULL,
  vc VARCHAR(40) NULL,
  vc_link VARCHAR(300) NULL,
  departments_count INT NOT NULL,
  status VARCHAR(40) NOT NULL,
  action_points_count INT NOT NULL DEFAULT 0,
  proceedings VARCHAR(10) NULL,
  weekday VARCHAR(12) NULL,
  countdown VARCHAR(40) NULL,
  cutoff VARCHAR(30) NULL,
  updates_received INT NULL,
  updates_total INT NULL,
  created_in_portal BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  -- When a meeting really started and ended, and who did it
  started_at DATETIME NULL,
  started_by VARCHAR(120) NULL,
  ended_at DATETIME NULL,
  ended_by VARCHAR(120) NULL,
  PRIMARY KEY (office_id, no),
  CONSTRAINT fk_meeting_office FOREIGN KEY (office_id) REFERENCES master_offices (id)
) ENGINE=InnoDB;

CREATE TABLE tbl_meeting_departments (
  office_id VARCHAR(30) NOT NULL,
  meeting_no INT NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  PRIMARY KEY (office_id, meeting_no, dept_id),
  CONSTRAINT fk_md_meeting FOREIGN KEY (office_id, meeting_no) REFERENCES tbl_meetings (office_id, no) ON DELETE CASCADE,
  CONSTRAINT fk_md_dept FOREIGN KEY (dept_id) REFERENCES master_departments (id)
) ENGINE=InnoDB;

CREATE TABLE tbl_agenda_items (
  office_id VARCHAR(30) NOT NULL,
  meeting_no INT NOT NULL,
  no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  minutes INT NOT NULL,
  used DECIMAL(6,2) NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'Upcoming',
  source VARCHAR(10) NOT NULL DEFAULT 'Auto',
  file_no VARCHAR(60) NULL,
  PRIMARY KEY (office_id, meeting_no, no),
  CONSTRAINT fk_agenda_meeting FOREIGN KEY (office_id, meeting_no) REFERENCES tbl_meetings (office_id, no) ON DELETE CASCADE,
  CONSTRAINT fk_agenda_dept FOREIGN KEY (dept_id) REFERENCES master_departments (id)
) ENGINE=InnoDB;

CREATE TABLE tbl_live_sessions (
  office_id VARCHAR(30) PRIMARY KEY,
  item INT NOT NULL,
  captured INT NOT NULL,
  confidential BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_live_office FOREIGN KEY (office_id) REFERENCES master_offices (id)
) ENGINE=InnoDB;

CREATE TABLE tbl_department_updates (
  office_id VARCHAR(30) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  state VARCHAR(20) NOT NULL,
  done INT NOT NULL,
  total INT NOT NULL,
  sort_order INT NOT NULL,
  PRIMARY KEY (office_id, dept_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------

CREATE TABLE tbl_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  channel VARCHAR(12) NOT NULL,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  meeting_ref VARCHAR(10) NOT NULL,
  sent_time VARCHAR(20) NOT NULL,
  day_group VARCHAR(12) NOT NULL,
  status VARCHAR(12) NOT NULL,
  unread BOOLEAN NOT NULL,
  escalation BOOLEAN NOT NULL DEFAULT FALSE,
  created_on DATE NULL,
  INDEX idx_note_office (office_id)
) ENGINE=InnoDB;

CREATE TABLE tbl_reminders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  officer VARCHAR(120) NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  channel VARCHAR(12) NOT NULL,
  template VARCHAR(60) NOT NULL,
  sent_time VARCHAR(20) NOT NULL,
  status VARCHAR(12) NOT NULL,
  INDEX idx_reminder_office (office_id)
) ENGINE=InnoDB;

-- Messages waiting for a WhatsApp, SMS or email gateway. The portal notification is sent at once.
CREATE TABLE tbl_outbox (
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

-- ---------------------------------------------------------------------------
-- Transcript, minutes and review
-- ---------------------------------------------------------------------------

-- kind 'record' is the last meeting's transcript, 'live' the meeting in progress.
-- agenda_no / agenda_title tag each line with the agenda item active when it was spoken.
CREATE TABLE tbl_transcript_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  kind VARCHAR(10) NOT NULL,
  spoken_at VARCHAR(10) NOT NULL,
  speaker_name VARCHAR(120) NULL,
  speaker_designation VARCHAR(160) NULL,
  lang CHAR(2) NOT NULL DEFAULT 'EN',
  content TEXT NOT NULL,
  marks JSON NULL,
  confidential VARCHAR(160) NULL,
  agenda_no INT NULL,
  agenda_title VARCHAR(255) NULL,
  INDEX idx_line_office (office_id, kind)
) ENGINE=InnoDB;

CREATE TABLE tbl_transcript_snippets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  meeting_no INT NOT NULL,
  spoken_at VARCHAR(10) NOT NULL,
  speaker VARCHAR(160) NOT NULL,
  content TEXT NOT NULL,
  INDEX idx_snippet_office (office_id)
) ENGINE=InnoDB;

CREATE TABLE tbl_decisions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  content TEXT NOT NULL,
  dept_id VARCHAR(30) NOT NULL,
  spoken_at VARCHAR(10) NOT NULL,
  INDEX idx_decision_office (office_id)
) ENGINE=InnoDB;

CREATE TABLE tbl_draft_paragraphs (
  office_id VARCHAR(30) NOT NULL,
  id VARCHAR(10) NOT NULL,
  section VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  content_hi TEXT NOT NULL,
  confidence VARCHAR(10) NOT NULL,
  state VARCHAR(10) NOT NULL,
  sort_order INT NOT NULL,
  PRIMARY KEY (office_id, id)
) ENGINE=InnoDB;

CREATE TABLE tbl_draft_action_rows (
  office_id VARCHAR(30) NOT NULL,
  id VARCHAR(10) NOT NULL,
  action_text TEXT NOT NULL,
  dept_id VARCHAR(30) NOT NULL DEFAULT '',
  officer VARCHAR(120) NOT NULL DEFAULT '',
  deadline DATE NULL,
  priority VARCHAR(10) NOT NULL,
  confidence VARCHAR(10) NOT NULL,
  spoken_at VARCHAR(10) NOT NULL,
  verified BOOLEAN NOT NULL,
  sort_order INT NOT NULL,
  PRIMARY KEY (office_id, id)
) ENGINE=InnoDB;

CREATE TABLE tbl_review_changes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  kind VARCHAR(12) NOT NULL,
  content TEXT NOT NULL,
  changed_by VARCHAR(120) NOT NULL,
  INDEX idx_change_office (office_id)
) ENGINE=InnoDB;

CREATE TABLE tbl_review_comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  author VARCHAR(120) NOT NULL,
  author_role VARCHAR(120) NOT NULL,
  written_at VARCHAR(30) NOT NULL,
  content TEXT NOT NULL,
  INDEX idx_comment_office (office_id)
) ENGINE=InnoDB;

CREATE TABLE tbl_live_detections (
  office_id VARCHAR(30) NOT NULL,
  id VARCHAR(10) NOT NULL,
  kind VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  dept_id VARCHAR(30) NULL,
  officer VARCHAR(120) NULL,
  deadline_text VARCHAR(60) NULL,
  deadline_date VARCHAR(10) NULL,
  confidence VARCHAR(10) NOT NULL,
  at_line INT NOT NULL,
  sort_order INT NOT NULL,
  PRIMARY KEY (office_id, id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Insights and screen content
-- ---------------------------------------------------------------------------

CREATE TABLE tbl_insights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  kind VARCHAR(40) NOT NULL,
  content TEXT NOT NULL,
  confidence VARCHAR(10) NOT NULL,
  cta VARCHAR(40) NOT NULL,
  sources JSON NOT NULL,
  INDEX idx_insight_office (office_id)
) ENGINE=InnoDB;

-- Pre-written Ask AI answers, tried in order
CREATE TABLE tbl_ask_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  pattern VARCHAR(255) NOT NULL,
  payload JSON NOT NULL,
  INDEX idx_ask_office (office_id)
) ENGINE=InnoDB;

-- Figures and narrative blocks used by a single screen, as JSON
CREATE TABLE tbl_office_content (
  office_id VARCHAR(30) NOT NULL,
  content_key VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  PRIMARY KEY (office_id, content_key)
) ENGINE=InnoDB;

CREATE TABLE tbl_saved_views (
  office_id VARCHAR(30) NOT NULL,
  role VARCHAR(10) NOT NULL,
  name VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  PRIMARY KEY (office_id, role, name)
) ENGINE=InnoDB;

CREATE TABLE tbl_audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  office_id VARCHAR(30) NOT NULL,
  happened_at VARCHAR(30) NOT NULL,
  who VARCHAR(120) NOT NULL,
  what VARCHAR(255) NOT NULL,
  target VARCHAR(120) NOT NULL,
  before_value VARCHAR(255) NULL,
  after_value VARCHAR(255) NULL,
  note TEXT NULL,
  ip VARCHAR(45) NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  INDEX idx_audit_office (office_id, id)
) ENGINE=InnoDB;
