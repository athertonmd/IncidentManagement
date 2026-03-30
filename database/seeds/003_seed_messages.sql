-- Seed: 003_seed_messages.sql
-- Sample internal messages for incident 1 targeting agent u2 (Ben Okafor) and group g1 (Air Team)

INSERT INTO internal_messages (id, incident_id, sender_id, sender_name, recipient_type, recipient_id, body, created_at) VALUES
  ('00000000-0000-0000-000a-000000000001',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'agent', '00000000-0000-0000-0000-000000000002',
   'Ben, please prioritise the meal vouchers — passengers have been waiting over 2 hours.',
   NOW() - INTERVAL '1 hour 30 minutes'),

  ('00000000-0000-0000-000a-000000000002',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'group', '00000000-0000-0000-0001-000000000001',
   'Air Team: Storm Ciara update — all BA flights cancelled until 18:00 UTC. Focus on rebooking to alternative carriers.',
   NOW() - INTERVAL '1 hour'),

  ('00000000-0000-0000-000a-000000000003',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'agent', '00000000-0000-0000-0000-000000000002',
   'Update: Heathrow lounges are now offering complimentary refreshments. Coordinate with lounge staff.',
   NOW() - INTERVAL '45 minutes');
