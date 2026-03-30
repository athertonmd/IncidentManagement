-- Seed: 001_seed.sql
-- Deterministic seed data for IncidentManager
-- All UUIDs are fixed for repeatability

-- ============================================================
-- USERS (8 agents + 1 incident manager = 9 total)
-- ============================================================
INSERT INTO users (id, cognito_sub, display_name, email, created_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'cognito-sub-001', 'Alice Thornton',   'alice.thornton@tmc.example',   NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000002', 'cognito-sub-002', 'Ben Okafor',        'ben.okafor@tmc.example',        NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000003', 'cognito-sub-003', 'Clara Mendes',      'clara.mendes@tmc.example',      NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000004', 'cognito-sub-004', 'David Park',        'david.park@tmc.example',        NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000005', 'cognito-sub-005', 'Elena Vasquez',     'elena.vasquez@tmc.example',     NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000006', 'cognito-sub-006', 'Finn Larsen',       'finn.larsen@tmc.example',       NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000007', 'cognito-sub-007', 'Grace Nwosu',       'grace.nwosu@tmc.example',       NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000008', 'cognito-sub-008', 'Hiro Tanaka',       'hiro.tanaka@tmc.example',       NOW() - INTERVAL '30 days'),
  ('00000000-0000-0000-0000-000000000009', 'cognito-sub-009', 'Isabel Ferreira',   'isabel.ferreira@tmc.example',   NOW() - INTERVAL '30 days');

-- ============================================================
-- REUSABLE AGENT GROUPS (4 reusable groups, no incident_id)
-- ============================================================
INSERT INTO agent_groups (id, name, is_reusable, incident_id, created_at, updated_at) VALUES
  ('00000000-0000-0000-0001-000000000001', 'Air Team',    TRUE, NULL, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0001-000000000002', 'Rail Team',   TRUE, NULL, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0001-000000000003', 'VIP Desk',    TRUE, NULL, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0001-000000000004', 'Hotel Desk',  TRUE, NULL, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days');

-- ============================================================
-- GROUP MEMBERS
-- Air Team: Alice, Ben, Clara
-- Rail Team: David, Elena
-- VIP Desk: Finn, Grace
-- Hotel Desk: Hiro, Isabel
-- ============================================================
INSERT INTO group_members (id, group_id, user_id, joined_at) VALUES
  ('00000000-0000-0000-0002-000000000001', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0000-000000000001', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000002', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0000-000000000002', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000003', '00000000-0000-0000-0001-000000000001', '00000000-0000-0000-0000-000000000003', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000004', '00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0000-000000000004', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000005', '00000000-0000-0000-0001-000000000002', '00000000-0000-0000-0000-000000000005', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000006', '00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0000-000000000006', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000007', '00000000-0000-0000-0001-000000000003', '00000000-0000-0000-0000-000000000007', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000008', '00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0000-000000000008', NOW() - INTERVAL '60 days'),
  ('00000000-0000-0000-0002-000000000009', '00000000-0000-0000-0001-000000000004', '00000000-0000-0000-0000-000000000009', NOW() - INTERVAL '60 days');

-- ============================================================
-- INCIDENTS (3 incidents: critical, medium, low)
-- Incident manager: Alice (00000000-0000-0000-0000-000000000001)
-- ============================================================
INSERT INTO incidents (id, title, status, severity, region, incident_manager_id, created_at, updated_at) VALUES
  ('00000000-0000-0000-0003-000000000001',
   'LHR Mass Cancellation – Storm Ciara',
   'open', 'critical', 'EMEA',
   '00000000-0000-0000-0000-000000000001',
   NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours'),

  ('00000000-0000-0000-0003-000000000002',
   'Paris Rail Strike – Eurostar Disruption',
   'monitoring', 'medium', 'EMEA',
   '00000000-0000-0000-0000-000000000001',
   NOW() - INTERVAL '1 day', NOW() - INTERVAL '6 hours'),

  ('00000000-0000-0000-0003-000000000003',
   'NYC Hotel Overbooking – Midtown Properties',
   'resolved', 'low', 'AMER',
   '00000000-0000-0000-0000-000000000001',
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day');

-- ============================================================
-- INCIDENT CLIENTS
-- ============================================================
INSERT INTO incident_clients (id, incident_id, client_name) VALUES
  ('00000000-0000-0000-0004-000000000001', '00000000-0000-0000-0003-000000000001', 'Acme Corp'),
  ('00000000-0000-0000-0004-000000000002', '00000000-0000-0000-0003-000000000001', 'GlobalTech Ltd'),
  ('00000000-0000-0000-0004-000000000003', '00000000-0000-0000-0003-000000000002', 'Meridian Finance'),
  ('00000000-0000-0000-0004-000000000004', '00000000-0000-0000-0003-000000000003', 'Apex Consulting');

-- ============================================================
-- INCIDENT TRAVELLERS
-- ============================================================
INSERT INTO incident_travellers (id, incident_id, traveller_name, traveller_ref) VALUES
  ('00000000-0000-0000-0005-000000000001', '00000000-0000-0000-0003-000000000001', 'James Whitfield',  'TRV-001'),
  ('00000000-0000-0000-0005-000000000002', '00000000-0000-0000-0003-000000000001', 'Priya Sharma',     'TRV-002'),
  ('00000000-0000-0000-0005-000000000003', '00000000-0000-0000-0003-000000000001', 'Marco Bianchi',    'TRV-003'),
  ('00000000-0000-0000-0005-000000000004', '00000000-0000-0000-0003-000000000002', 'Sophie Laurent',   'TRV-004'),
  ('00000000-0000-0000-0005-000000000005', '00000000-0000-0000-0003-000000000002', 'Kenji Watanabe',   'TRV-005'),
  ('00000000-0000-0000-0005-000000000006', '00000000-0000-0000-0003-000000000003', 'Rachel Kim',       'TRV-006');

-- ============================================================
-- INCIDENT GROUPS (assign reusable groups to incidents)
-- Incident 1 (critical): Air Team + VIP Desk + Hotel Desk
-- Incident 2 (medium):   Rail Team + Hotel Desk
-- Incident 3 (low):      Hotel Desk
-- ============================================================
INSERT INTO incident_groups (id, incident_id, group_id, assigned_at) VALUES
  ('00000000-0000-0000-0006-000000000001', '00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0001-000000000001', NOW() - INTERVAL '2 hours'),
  ('00000000-0000-0000-0006-000000000002', '00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0001-000000000003', NOW() - INTERVAL '2 hours'),
  ('00000000-0000-0000-0006-000000000003', '00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0001-000000000004', NOW() - INTERVAL '2 hours'),
  ('00000000-0000-0000-0006-000000000004', '00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0001-000000000002', NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0006-000000000005', '00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0001-000000000004', NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0006-000000000006', '00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0001-000000000004', NOW() - INTERVAL '3 days');

-- ============================================================
-- TASKS (10 tasks across multiple groups)
-- ============================================================
INSERT INTO tasks (id, incident_id, group_id, agent_id, title, description, priority, status, due_time, created_at, updated_at) VALUES
  -- Incident 1 – Air Team (3 tasks)
  ('00000000-0000-0000-0007-000000000001',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000001',
   '00000000-0000-0000-0000-000000000001',
   'Rebook all affected LHR flights',
   'Contact airline ops to rebook passengers on next available departures.',
   'critical', 'in_progress',
   NOW() + INTERVAL '3 hours',
   NOW() - INTERVAL '1 hour 50 minutes', NOW() - INTERVAL '1 hour 30 minutes'),

  ('00000000-0000-0000-0007-000000000002',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000001',
   '00000000-0000-0000-0000-000000000002',
   'Issue meal and accommodation vouchers',
   'Coordinate with airport lounge for voucher distribution.',
   'high', 'assigned',
   NOW() + INTERVAL '1 hour',
   NOW() - INTERVAL '1 hour 45 minutes', NOW() - INTERVAL '1 hour 45 minutes'),

  ('00000000-0000-0000-0007-000000000003',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000001',
   NULL,
   'Update flight status board',
   'Ensure real-time status is reflected on the TMC portal.',
   'medium', 'new',
   NOW() + INTERVAL '30 minutes',
   NOW() - INTERVAL '1 hour 40 minutes', NOW() - INTERVAL '1 hour 40 minutes'),

  -- Incident 1 – VIP Desk (2 tasks)
  ('00000000-0000-0000-0007-000000000004',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000003',
   '00000000-0000-0000-0000-000000000006',
   'Contact VIP travellers directly',
   'Call all VIP-tier travellers to confirm rebooking options.',
   'critical', 'in_progress',
   NOW() + INTERVAL '2 hours',
   NOW() - INTERVAL '1 hour 50 minutes', NOW() - INTERVAL '1 hour 20 minutes'),

  ('00000000-0000-0000-0007-000000000005',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000003',
   '00000000-0000-0000-0000-000000000007',
   'Arrange private transfer for VIP clients',
   'Book executive cars for Acme Corp VIPs.',
   'high', 'assigned',
   NOW() + INTERVAL '4 hours',
   NOW() - INTERVAL '1 hour 30 minutes', NOW() - INTERVAL '1 hour 30 minutes'),

  -- Incident 1 – Hotel Desk (1 task)
  ('00000000-0000-0000-0007-000000000006',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0001-000000000004',
   '00000000-0000-0000-0000-000000000008',
   'Source overnight accommodation near LHR',
   'Block-book rooms at Heathrow hotels for stranded passengers.',
   'high', 'in_progress',
   NOW() + INTERVAL '2 hours',
   NOW() - INTERVAL '1 hour 45 minutes', NOW() - INTERVAL '1 hour'),

  -- Incident 2 – Rail Team (2 tasks)
  ('00000000-0000-0000-0007-000000000007',
   '00000000-0000-0000-0003-000000000002',
   '00000000-0000-0000-0001-000000000002',
   '00000000-0000-0000-0000-000000000004',
   'Identify alternative rail routes Paris–London',
   'Check Thalys and domestic SNCF options.',
   'medium', 'completed',
   NOW() - INTERVAL '6 hours',
   NOW() - INTERVAL '1 day', NOW() - INTERVAL '8 hours'),

  ('00000000-0000-0000-0007-000000000008',
   '00000000-0000-0000-0003-000000000002',
   '00000000-0000-0000-0001-000000000002',
   '00000000-0000-0000-0000-000000000005',
   'Notify affected rail travellers of delay',
   'Send SMS updates to all travellers on disrupted Eurostar services.',
   'medium', 'in_progress',
   NOW() + INTERVAL '2 hours',
   NOW() - INTERVAL '20 hours', NOW() - INTERVAL '10 hours'),

  -- Incident 3 – Hotel Desk (2 tasks)
  ('00000000-0000-0000-0007-000000000009',
   '00000000-0000-0000-0003-000000000003',
   '00000000-0000-0000-0001-000000000004',
   '00000000-0000-0000-0000-000000000009',
   'Relocate overbooked guests to alternative hotels',
   'Arrange moves to nearby Midtown properties with equivalent rating.',
   'low', 'completed',
   NOW() - INTERVAL '2 days',
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days'),

  ('00000000-0000-0000-0007-000000000010',
   '00000000-0000-0000-0003-000000000003',
   '00000000-0000-0000-0001-000000000004',
   '00000000-0000-0000-0000-000000000008',
   'Confirm compensation credits with hotel chain',
   'Negotiate loyalty point compensation for affected guests.',
   'low', 'completed',
   NOW() - INTERVAL '1 day',
   NOW() - INTERVAL '3 days', NOW() - INTERVAL '1 day');

-- ============================================================
-- COMMUNICATIONS (6 communications)
-- ============================================================
INSERT INTO communications (id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at) VALUES
  -- Incident 1: call to traveller James Whitfield (linked to VIP task)
  ('00000000-0000-0000-0008-000000000001',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0007-000000000004',
   'traveller', 'TRV-001', 'phone', 'acknowledged',
   NOW() - INTERVAL '1 hour 15 minutes', NOW() - INTERVAL '1 hour'),

  -- Incident 1: email to client Acme Corp
  ('00000000-0000-0000-0008-000000000002',
   '00000000-0000-0000-0003-000000000001',
   NULL,
   'client', 'acme-corp', 'email', 'sent',
   NOW() - INTERVAL '1 hour 30 minutes', NOW() - INTERVAL '1 hour 20 minutes'),

  -- Incident 1: SMS to traveller Priya Sharma
  ('00000000-0000-0000-0008-000000000003',
   '00000000-0000-0000-0003-000000000001',
   '00000000-0000-0000-0007-000000000002',
   'traveller', 'TRV-002', 'sms', 'sent',
   NOW() - INTERVAL '1 hour 10 minutes', NOW() - INTERVAL '1 hour 5 minutes'),

  -- Incident 2: email to traveller Sophie Laurent
  ('00000000-0000-0000-0008-000000000004',
   '00000000-0000-0000-0003-000000000002',
   '00000000-0000-0000-0007-000000000008',
   'traveller', 'TRV-004', 'sms', 'acknowledged',
   NOW() - INTERVAL '18 hours', NOW() - INTERVAL '17 hours'),

  -- Incident 2: email to client Meridian Finance
  ('00000000-0000-0000-0008-000000000005',
   '00000000-0000-0000-0003-000000000002',
   NULL,
   'client', 'meridian-finance', 'email', 'sent',
   NOW() - INTERVAL '20 hours', NOW() - INTERVAL '19 hours'),

  -- Incident 3: chat to traveller Rachel Kim (resolved)
  ('00000000-0000-0000-0008-000000000006',
   '00000000-0000-0000-0003-000000000003',
   '00000000-0000-0000-0007-000000000009',
   'traveller', 'TRV-006', 'chat', 'acknowledged',
   NOW() - INTERVAL '2 days 12 hours', NOW() - INTERVAL '2 days 10 hours');

-- ============================================================
-- AUDIT LOGS
-- ============================================================
INSERT INTO audit_logs (id, incident_id, action, actor_id, actor_name, target_type, target_id, metadata, created_at) VALUES
  -- Incident 1 created
  ('00000000-0000-0000-0009-000000000001',
   '00000000-0000-0000-0003-000000000001',
   'incident_created',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'incident', '00000000-0000-0000-0003-000000000001',
   '{"severity":"critical","status":"open"}',
   NOW() - INTERVAL '2 hours'),

  -- Air Team assigned to incident 1
  ('00000000-0000-0000-0009-000000000002',
   '00000000-0000-0000-0003-000000000001',
   'group_assigned',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'agent_group', '00000000-0000-0000-0001-000000000001',
   '{"group_name":"Air Team"}',
   NOW() - INTERVAL '2 hours'),

  -- Task 1 created
  ('00000000-0000-0000-0009-000000000003',
   '00000000-0000-0000-0003-000000000001',
   'task_created',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'task', '00000000-0000-0000-0007-000000000001',
   '{"title":"Rebook all affected LHR flights","priority":"critical"}',
   NOW() - INTERVAL '1 hour 50 minutes'),

  -- Task 1 assigned to Alice
  ('00000000-0000-0000-0009-000000000004',
   '00000000-0000-0000-0003-000000000001',
   'task_assigned',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'task', '00000000-0000-0000-0007-000000000001',
   '{"agent_id":"00000000-0000-0000-0000-000000000001","agent_name":"Alice Thornton"}',
   NOW() - INTERVAL '1 hour 45 minutes'),

  -- Task 1 status changed to in_progress
  ('00000000-0000-0000-0009-000000000005',
   '00000000-0000-0000-0003-000000000001',
   'task_status_changed',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'task', '00000000-0000-0000-0007-000000000001',
   '{"previous_status":"assigned","new_status":"in_progress"}',
   NOW() - INTERVAL '1 hour 30 minutes'),

  -- Incident 2 created
  ('00000000-0000-0000-0009-000000000006',
   '00000000-0000-0000-0003-000000000002',
   'incident_created',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'incident', '00000000-0000-0000-0003-000000000002',
   '{"severity":"medium","status":"open"}',
   NOW() - INTERVAL '1 day'),

  -- Incident 2 status updated to monitoring
  ('00000000-0000-0000-0009-000000000007',
   '00000000-0000-0000-0003-000000000002',
   'incident_updated',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'incident', '00000000-0000-0000-0003-000000000002',
   '{"previous_status":"open","new_status":"monitoring"}',
   NOW() - INTERVAL '6 hours'),

  -- Incident 3 created
  ('00000000-0000-0000-0009-000000000008',
   '00000000-0000-0000-0003-000000000003',
   'incident_created',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'incident', '00000000-0000-0000-0003-000000000003',
   '{"severity":"low","status":"open"}',
   NOW() - INTERVAL '3 days'),

  -- Incident 3 resolved
  ('00000000-0000-0000-0009-000000000009',
   '00000000-0000-0000-0003-000000000003',
   'incident_updated',
   '00000000-0000-0000-0000-000000000001', 'Alice Thornton',
   'incident', '00000000-0000-0000-0003-000000000003',
   '{"previous_status":"open","new_status":"resolved"}',
   NOW() - INTERVAL '1 day');
