-- Participants of the Secretary, Panchayat and Rural Development TL office (office id: panchayat-and-rural-).
-- Source: P&RD letter No. 148/बैठक/22-1/2026 dated 26-10-2026 (weekly Tuesday meeting, 12:00, room S 01-24).
-- Safe to run again: an existing participant keeps its id and gets the names and designation below.
-- No login accounts are created; add contacts in Departments → Edit participant to give each a login.
--   mysql -u root tlmeeting_db < db/sql/prd_participants.sql

SET @office := 'panchayat-and-rural-';

INSERT INTO master_departments
  (id, office_id, name, name_hi, short_name, color_key, hod, nodal_officer,
   performance_index, performance_rank, rank_change, total, completed, pending, overdue, avg_days, ageing, sort_order)
VALUES
  (CONCAT(@office, 'dirp'),     @office, 'Directorate of Panchayat',                                          'पंचायत संचालनालय',                                    'Dir. Panchayat',  'rural',      'Director',                         '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 0),
  (CONCAT(@office, 'devcom'),   @office, 'Office of the Development Commissioner',                            'विकास आयुक्त कार्यालय',                                'Dev. Commissioner','planning',  'Additional Development Commissioner','', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 1),
  (CONCAT(@office, 'mgnrega'),  @office, 'Mahatma Gandhi NREGA',                                              'महात्मा गांधी नरेगा',                                   'MGNREGA',         'labour',     'Commissioner',                     '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 2),
  (CONCAT(@office, 'sird'),     @office, 'Thakur Pyarelal State Institute of Panchayat and Rural Development', 'ठाकुर प्यारेलाल राज्य पंचायत एवं ग्रामीण विकास संस्थान', 'SIRD Nimora',     'higher',     'Director',                         '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 3),
  (CONCAT(@office, 'pmay'),     @office, 'Pradhan Mantri Awas Yojana (Gramin)',                               'प्रधानमंत्री आवास योजना',                               'PMAY-G',          'housing',    'Director',                         '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 4),
  (CONCAT(@office, 'socaudit'), @office, 'Social Audit Unit',                                                 'सामाजिक अंकेक्षण इकाई',                                 'Social Audit',    'finance',    'Director',                         '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 5),
  (CONCAT(@office, 'srlm'),     @office, 'State Rural Livelihood Mission',                                    'राज्य ग्रामीण आजीविका मिशन',                             'SRLM (Bihan)',    'wcd',        'Mission Director',                 '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 6),
  (CONCAT(@office, 'sbm'),      @office, 'Swachh Bharat Mission (Gramin)',                                    'स्वच्छ भारत मिशन',                                      'SBM-G',           'health',     'Mission Director',                 '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 7),
  (CONCAT(@office, 'cgrrda'),   @office, 'Chhattisgarh Rural Road Development Agency',                        'छ.ग. ग्रामीण सड़क विकास अभिकरण',                         'CGRRDA',          'transport',  'Chief Executive Officer',          '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 8),
  (CONCAT(@office, 'res'),      @office, 'Rural Engineering Service',                                         'ग्रामीण यांत्रिकी सेवा',                                 'RES',             'pwd',        'Engineer-in-Chief',                '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 9),
  (CONCAT(@office, 'cmgsy'),    @office, 'Mukhyamantri Gram Sadak Yojana',                                    'मुख्यमंत्री ग्राम सड़क योजना',                            'CMGSY',           'water',      'Chief Engineer',                   '', 0,0,0,0,0,0,0,0,'[0,0,0,0]', 10)
ON DUPLICATE KEY UPDATE
  name = VALUES(name), name_hi = VALUES(name_hi), short_name = VALUES(short_name), hod = VALUES(hod), sort_order = VALUES(sort_order);

-- Each participant needs its update row, as the portal adds when a participant is created
INSERT IGNORE INTO tbl_department_updates (office_id, dept_id, state, done, total, sort_order)
SELECT office_id, id, 'Not submitted', 0, 0, sort_order FROM master_departments WHERE office_id = @office;

SELECT sort_order + 1 AS no, short_name, hod, name FROM master_departments WHERE office_id = @office ORDER BY sort_order;
