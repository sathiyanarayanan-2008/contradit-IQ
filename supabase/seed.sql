-- Fictional Demonstration Seed Data (NO real criminal evidence, NO pre-populated fake findings)

INSERT INTO public.cases (id, case_code, name, description, status, incident_date, is_demo)
VALUES
  (
    'demo-case-1',
    'FICT-2026-001',
    'Warehouse Delivery Discrepancy',
    'Fictional logistics review comparing two delivery reports for Warehouse A involving arrival times, box counts, and inspection/unloading sequence.',
    'Ready for Analysis',
    '2026-12-15',
    TRUE
  ),
  (
    'demo-case-2',
    'FICT-2026-002',
    'Missing Equipment Record',
    'Fictional inventory comparison checking storage room records and approximate witness recollections for misplaced laboratory equipment.',
    'Ready for Analysis',
    '2026-12-16',
    TRUE
  ),
  (
    'demo-case-3',
    'FICT-2026-003',
    'Community Event Schedule',
    'Fictional organizer records illustrating false-positive prevention across date format variations, approximate times, known hall aliases, unrelated events, missing details, and an explicit negation on projector status.',
    'Ready for Analysis',
    '2026-11-10',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.statements (id, case_id, source_identifier, source_type, statement_text, observation_date, sha256)
VALUES
  (
    'demo-1-stmt-a',
    'demo-case-1',
    'Statement A (Dock Log)',
    'Logistics Log',
    'The delivery arrived at Warehouse A at 10:30 AM on 15 December 2026. The vehicle carried 12 boxes and the inspection happened before unloading.',
    '2026-12-15',
    encode(digest('The delivery arrived at Warehouse A at 10:30 AM on 15 December 2026. The vehicle carried 12 boxes and the inspection happened before unloading.', 'sha256'), 'hex')
  ),
  (
    'demo-1-stmt-b',
    'demo-case-1',
    'Statement B (Receiving Clerk)',
    'Witness Statement',
    'The delivery arrived at Warehouse A at 11:15 AM on 15 December 2026. The vehicle carried 15 boxes and unloading happened before inspection.',
    '2026-12-15',
    encode(digest('The delivery arrived at Warehouse A at 11:15 AM on 15 December 2026. The vehicle carried 15 boxes and unloading happened before inspection.', 'sha256'), 'hex')
  ),
  (
    'demo-2-stmt-a',
    'demo-case-2',
    'Statement A (Inventory Form)',
    'Equipment Record',
    'The equipment was placed in Storage Room B at 4:00 PM.',
    '2026-12-16',
    encode(digest('The equipment was placed in Storage Room B at 4:00 PM.', 'sha256'), 'hex')
  ),
  (
    'demo-2-stmt-b',
    'demo-case-2',
    'Statement B (Transfer Note)',
    'Equipment Record',
    'The same equipment was placed in Storage Room C at 4:00 PM.',
    '2026-12-16',
    encode(digest('The same equipment was placed in Storage Room C at 4:00 PM.', 'sha256'), 'hex')
  ),
  (
    'demo-2-stmt-c',
    'demo-case-2',
    'Statement C (Technician Observation)',
    'Witness Statement',
    'I saw the equipment in Storage Room B at approximately 4:00 PM.',
    '2026-12-16',
    encode(digest('I saw the equipment in Storage Room B at approximately 4:00 PM.', 'sha256'), 'hex')
  ),
  (
    'demo-3-stmt-a',
    'demo-case-3',
    'Statement A (Lead Organizer)',
    'Organizer Note',
    'The community workshop registration opened at 9:00 AM on 2026-11-10 in Main Hall. Around 40 chairs were arranged. Refreshments were served at approximately 11:00 AM. The projector was working properly.',
    '2026-11-10',
    encode(digest('The community workshop registration opened at 9:00 AM on 2026-11-10 in Main Hall. Around 40 chairs were arranged. Refreshments were served at approximately 11:00 AM. The projector was working properly.', 'sha256'), 'hex')
  ),
  (
    'demo-3-stmt-b',
    'demo-case-3',
    'Statement B (Floor Coordinator)',
    'Organizer Note',
    'The community workshop registration opened at about 9:05 AM on 10 November 2026 in Central Hall. Forty chairs were arranged. The projector was not working properly. Separately, the evening cleanup started at 6:00 PM.',
    '2026-11-10',
    encode(digest('The community workshop registration opened at about 9:05 AM on 10 November 2026 in Central Hall. Forty chairs were arranged. The projector was not working properly. Separately, the evening cleanup started at 6:00 PM.', 'sha256'), 'hex')
  ),
  (
    'demo-3-stmt-c',
    'demo-case-3',
    'Statement C (Volunteer Helper)',
    'Witness Statement',
    'Registration occurred in the morning, and extra banners were delivered to the stage area.',
    '2026-11-10',
    encode(digest('Registration occurred in the morning, and extra banners were delivered to the stage area.', 'sha256'), 'hex')
  )
ON CONFLICT (id) DO NOTHING;
