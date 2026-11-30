-- Holidays from the Government of Chhattisgarh calendar (https://cgstate.gov.in/en/calendar).
-- Copied in by the portal, so the calendar still shows them when that site is down.
CREATE TABLE master_holidays (
  holiday_date DATE NOT NULL,
  name VARCHAR(160) NOT NULL,
  name_hi VARCHAR(200) NOT NULL DEFAULT '',
  -- Govt, Local or Optional, as the state calendar groups them
  category VARCHAR(10) NOT NULL,
  letter_url VARCHAR(500) NULL,
  fetched_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (holiday_date, name),
  KEY ix_holiday_category (category)
) ENGINE=InnoDB;
