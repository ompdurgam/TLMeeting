-- Lists read by office, and the clean-up of old sessions and sign-in attempts
ALTER TABLE attachments ADD INDEX idx_attachment_office (office_id, id);
ALTER TABLE sessions ADD INDEX idx_session_expiry (expires_at);
ALTER TABLE login_attempts ADD INDEX idx_attempt_time (happened_at);
