-- Designations offered while typing a designation (participants, users, offices). Free text is still allowed.
-- Filled from db/seeds/31_master_designations.json, which comes from config/designations.json.
CREATE TABLE master_designations (
  id INT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  name_hi VARCHAR(200) NOT NULL DEFAULT '',
  -- The service or department line it belongs to; within a cadre, sort_order runs from lowest to highest
  cadre VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL,
  CONSTRAINT uq_designation_name UNIQUE (name)
) ENGINE=InnoDB;
