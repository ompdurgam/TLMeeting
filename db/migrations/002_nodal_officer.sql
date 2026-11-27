-- The officer who answers for a department between meetings
ALTER TABLE departments ADD COLUMN nodal_officer VARCHAR(120) NOT NULL DEFAULT '' AFTER hod;
