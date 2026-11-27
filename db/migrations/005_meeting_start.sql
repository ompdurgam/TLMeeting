-- When a meeting really started and ended, and who did it
ALTER TABLE meetings
  ADD COLUMN started_at DATETIME NULL,
  ADD COLUMN started_by VARCHAR(120) NULL,
  ADD COLUMN ended_at DATETIME NULL,
  ADD COLUMN ended_by VARCHAR(120) NULL;
