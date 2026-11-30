-- The government's list of department names, nothing else. id is the S.No. in that list.
CREATE TABLE master_department_names (
  id INT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  CONSTRAINT uq_department_name UNIQUE (name)
) ENGINE=InnoDB;
