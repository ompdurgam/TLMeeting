ALTER TABLE master_departments
  ADD COLUMN email VARCHAR(160) NULL AFTER nodal_officer,
  ADD COLUMN mobile VARCHAR(20) NULL AFTER email;
