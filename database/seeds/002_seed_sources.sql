-- Seed: 002_seed_sources.sql
-- Sample data sources for incidents 1 and 2
-- All UUIDs are fixed for repeatability

-- ============================================================
-- INCIDENT SOURCES
-- Incident 1: LHR Mass Cancellation – Storm Ciara (3 sources)
-- Incident 2: Paris Rail Strike – Eurostar Disruption (3 sources)
-- ============================================================
INSERT INTO incident_sources (id, incident_id, source_name, source_url, ai_summary, created_at) VALUES
  -- Incident 1 sources
  ('00000000-0000-0000-000a-000000000001',
   '00000000-0000-0000-0003-000000000001',
   'Riskline',
   'https://www.riskline.com/alerts/uk-storm-ciara-heathrow-cancellations',
   'Storm Ciara is causing widespread flight cancellations at London Heathrow. Over 200 departures have been grounded since early morning, with wind gusts exceeding 80 mph. Airlines are offering free rebooking for affected passengers. Disruption is expected to continue through the next 24 hours as the storm tracks northeast across the UK.',
   NOW() - INTERVAL '1 hour 55 minutes'),

  ('00000000-0000-0000-000a-000000000002',
   '00000000-0000-0000-0003-000000000001',
   'BBC News',
   'https://www.bbc.co.uk/news/uk-storm-ciara-travel-disruption',
   'BBC reports that Heathrow Airport has cancelled over 200 flights due to Storm Ciara. Passengers are stranded in terminals with limited hotel availability nearby. The Met Office has issued an amber weather warning for wind across southern England. Ground transport links to the airport are also experiencing delays.',
   NOW() - INTERVAL '1 hour 40 minutes'),

  ('00000000-0000-0000-000a-000000000003',
   '00000000-0000-0000-0003-000000000001',
   'UK FCDO',
   'https://www.gov.uk/foreign-travel-advice/united-kingdom/storm-ciara',
   'The UK Foreign, Commonwealth and Development Office advises travellers to check with their airline before heading to the airport. Heathrow operations are severely impacted by Storm Ciara. Travellers should expect significant delays and cancellations across all terminals. The FCDO recommends having contingency plans for accommodation and onward travel.',
   NOW() - INTERVAL '1 hour 30 minutes'),

  -- Incident 2 sources
  ('00000000-0000-0000-000a-000000000004',
   '00000000-0000-0000-0003-000000000002',
   'Reuters',
   'https://www.reuters.com/world/europe/france-rail-strike-eurostar-disruption',
   'French rail workers have launched a 48-hour strike affecting Eurostar and domestic SNCF services. Approximately 60% of Eurostar departures from Paris Gare du Nord have been cancelled. The strike is in response to proposed pension reforms. Thalys services to Brussels and Amsterdam are operating a reduced timetable but remain available as an alternative route.',
   NOW() - INTERVAL '22 hours'),

  ('00000000-0000-0000-000a-000000000005',
   '00000000-0000-0000-0003-000000000002',
   'X/Twitter',
   'https://x.com/euroaborations/status/paris-strike-update',
   'Multiple traveller reports on X confirm long queues at Gare du Nord with limited Eurostar staff available. Some passengers report being redirected to bus replacement services to Calais. Eurostar official account advises passengers to delay travel if possible and check their app for real-time updates on service availability.',
   NOW() - INTERVAL '20 hours'),

  ('00000000-0000-0000-000a-000000000006',
   '00000000-0000-0000-0003-000000000002',
   'BBC News',
   'https://www.bbc.co.uk/news/world-europe-paris-rail-strike',
   'BBC reports that the French rail strike is entering its second day with no resolution in sight. Eurostar has cancelled the majority of its Paris-London services. Passengers with bookings are being offered free exchanges for travel dates after the strike period. Alternative cross-Channel options including ferry services are experiencing high demand.',
   NOW() - INTERVAL '18 hours');
