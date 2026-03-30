import type { Incident, Task, Communication, AuditLog, Agent, IncidentSource, InternalMessage } from '@incident-manager/shared';
import type { IncidentDetail } from '../api/incidents.js';
import type { TaskWithOverdue } from '../api/tasks.js';
import type { GroupWithCount, IncidentGroup } from '../api/groups.js';

// ---------------------------------------------------------------------------
// Seed data — mirrors database/seeds/001_seed.sql
// ---------------------------------------------------------------------------

export const DEMO_USERS: (Agent & { id: string })[] = [
  { id: 'u1', displayName: 'Alice Thornton', email: 'alice.thornton@tmc.example', cognitoSub: 'demo-sub-001' },
  { id: 'u2', displayName: 'Ben Okafor', email: 'ben.okafor@tmc.example', cognitoSub: 'demo-sub-002' },
  { id: 'u3', displayName: 'Clara Mendes', email: 'clara.mendes@tmc.example', cognitoSub: 'demo-sub-003' },
  { id: 'u4', displayName: 'David Park', email: 'david.park@tmc.example', cognitoSub: 'demo-sub-004' },
  { id: 'u5', displayName: 'Elena Vasquez', email: 'elena.vasquez@tmc.example', cognitoSub: 'demo-sub-005' },
  { id: 'u6', displayName: 'Finn Larsen', email: 'finn.larsen@tmc.example', cognitoSub: 'demo-sub-006' },
  { id: 'u7', displayName: 'Grace Nwosu', email: 'grace.nwosu@tmc.example', cognitoSub: 'demo-sub-007' },
  { id: 'u8', displayName: 'Hiro Tanaka', email: 'hiro.tanaka@tmc.example', cognitoSub: 'demo-sub-008' },
  { id: 'u9', displayName: 'Isabel Ferreira', email: 'isabel.ferreira@tmc.example', cognitoSub: 'demo-sub-009' },
];

const now = new Date();
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

export const DEMO_INCIDENTS: IncidentDetail[] = [
  {
    id: 'inc1',
    title: 'LHR Mass Cancellation – Storm Ciara',
    status: 'open',
    severity: 'critical',
    region: 'EMEA',
    incidentManagerId: 'u1',
    createdAt: ago(120),
    updatedAt: ago(120),
    clients: [{ id: 'cl1', clientName: 'Acme Corp' }, { id: 'cl2', clientName: 'GlobalTech Ltd' }],
    travellers: [
      { id: 'tr1', travellerName: 'James Whitfield', travellerRef: 'TRV-001' },
      { id: 'tr2', travellerName: 'Priya Sharma', travellerRef: 'TRV-002' },
      { id: 'tr3', travellerName: 'Marco Bianchi', travellerRef: 'TRV-003' },
    ],
  },
  {
    id: 'inc2',
    title: 'Paris Rail Strike – Eurostar Disruption',
    status: 'monitoring',
    severity: 'medium',
    region: 'EMEA',
    incidentManagerId: 'u1',
    createdAt: ago(1440),
    updatedAt: ago(360),
    clients: [{ id: 'cl3', clientName: 'Meridian Finance' }],
    travellers: [
      { id: 'tr4', travellerName: 'Sophie Laurent', travellerRef: 'TRV-004' },
      { id: 'tr5', travellerName: 'Kenji Watanabe', travellerRef: 'TRV-005' },
    ],
  },
  {
    id: 'inc3',
    title: 'NYC Hotel Overbooking – Midtown Properties',
    status: 'resolved',
    severity: 'low',
    region: 'AMER',
    incidentManagerId: 'u1',
    createdAt: ago(4320),
    updatedAt: ago(1440),
    clients: [{ id: 'cl4', clientName: 'Apex Consulting' }],
    travellers: [{ id: 'tr6', travellerName: 'Rachel Kim', travellerRef: 'TRV-006' }],
  },
];

export const DEMO_GROUPS: GroupWithCount[] = [
  { id: 'g1', name: 'Air Team', isReusable: true, memberCount: 3, createdAt: ago(86400), updatedAt: ago(86400) },
  { id: 'g2', name: 'Rail Team', isReusable: true, memberCount: 2, createdAt: ago(86400), updatedAt: ago(86400) },
  { id: 'g3', name: 'VIP Desk', isReusable: true, memberCount: 2, createdAt: ago(86400), updatedAt: ago(86400) },
  { id: 'g4', name: 'Hotel Desk', isReusable: true, memberCount: 2, createdAt: ago(86400), updatedAt: ago(86400) },
];

export const DEMO_GROUP_MEMBERS: Record<string, (Agent & { id: string; joinedAt: string })[]> = {
  g1: [
    { ...DEMO_USERS[0], joinedAt: ago(86400) },
    { ...DEMO_USERS[1], joinedAt: ago(86400) },
    { ...DEMO_USERS[2], joinedAt: ago(86400) },
  ],
  g2: [
    { ...DEMO_USERS[3], joinedAt: ago(86400) },
    { ...DEMO_USERS[4], joinedAt: ago(86400) },
  ],
  g3: [
    { ...DEMO_USERS[5], joinedAt: ago(86400) },
    { ...DEMO_USERS[6], joinedAt: ago(86400) },
  ],
  g4: [
    { ...DEMO_USERS[7], joinedAt: ago(86400) },
    { ...DEMO_USERS[8], joinedAt: ago(86400) },
  ],
};

export const DEMO_INCIDENT_GROUPS: Record<string, IncidentGroup[]> = {
  inc1: [
    { id: 'ig1', name: 'Air Team', isReusable: true, assignedAt: ago(120) },
    { id: 'ig3', name: 'VIP Desk', isReusable: true, assignedAt: ago(120) },
    { id: 'ig4', name: 'Hotel Desk', isReusable: true, assignedAt: ago(120) },
  ],
  inc2: [
    { id: 'ig2', name: 'Rail Team', isReusable: true, assignedAt: ago(1440) },
    { id: 'ig4b', name: 'Hotel Desk', isReusable: true, assignedAt: ago(1440) },
  ],
  inc3: [
    { id: 'ig4c', name: 'Hotel Desk', isReusable: true, assignedAt: ago(4320) },
  ],
};

export const DEMO_TASKS: Record<string, TaskWithOverdue[]> = {
  inc1: [
    { id: 't1', incidentId: 'inc1', groupId: 'ig1', agentId: 'u1', title: 'Rebook all affected LHR flights', description: 'Contact airline ops to rebook passengers.', priority: 'critical', status: 'in_progress', dueTime: new Date(now.getTime() + 3 * 3600_000).toISOString(), createdAt: ago(110), updatedAt: ago(90), isOverdue: false },
    { id: 't2', incidentId: 'inc1', groupId: 'ig1', agentId: 'u2', title: 'Issue meal and accommodation vouchers', priority: 'high', status: 'assigned', dueTime: new Date(now.getTime() + 3600_000).toISOString(), createdAt: ago(105), updatedAt: ago(105), isOverdue: false },
    { id: 't3', incidentId: 'inc1', groupId: 'ig1', title: 'Update flight status board', priority: 'medium', status: 'new', dueTime: ago(-30), createdAt: ago(100), updatedAt: ago(100), isOverdue: true },
    { id: 't4', incidentId: 'inc1', groupId: 'ig3', agentId: 'u6', title: 'Contact VIP travellers directly', priority: 'critical', status: 'in_progress', dueTime: new Date(now.getTime() + 2 * 3600_000).toISOString(), createdAt: ago(110), updatedAt: ago(80), isOverdue: false },
    { id: 't5', incidentId: 'inc1', groupId: 'ig3', agentId: 'u7', title: 'Arrange private transfer for VIP clients', priority: 'high', status: 'assigned', dueTime: new Date(now.getTime() + 4 * 3600_000).toISOString(), createdAt: ago(90), updatedAt: ago(90), isOverdue: false },
    { id: 't6', incidentId: 'inc1', groupId: 'ig4', agentId: 'u8', title: 'Source overnight accommodation near LHR', priority: 'high', status: 'in_progress', dueTime: new Date(now.getTime() + 2 * 3600_000).toISOString(), createdAt: ago(105), updatedAt: ago(60), isOverdue: false },
  ],
  inc2: [
    { id: 't7', incidentId: 'inc2', groupId: 'ig2', agentId: 'u4', title: 'Identify alternative rail routes Paris–London', priority: 'medium', status: 'completed', dueTime: ago(360), createdAt: ago(1440), updatedAt: ago(480), isOverdue: false },
    { id: 't8', incidentId: 'inc2', groupId: 'ig2', agentId: 'u5', title: 'Notify affected rail travellers of delay', priority: 'medium', status: 'in_progress', dueTime: new Date(now.getTime() + 2 * 3600_000).toISOString(), createdAt: ago(1200), updatedAt: ago(600), isOverdue: false },
  ],
  inc3: [
    { id: 't9', incidentId: 'inc3', groupId: 'ig4c', agentId: 'u9', title: 'Relocate overbooked guests to alternative hotels', priority: 'low', status: 'completed', dueTime: ago(2880), createdAt: ago(4320), updatedAt: ago(2880), isOverdue: false },
    { id: 't10', incidentId: 'inc3', groupId: 'ig4c', agentId: 'u8', title: 'Confirm compensation credits with hotel chain', priority: 'low', status: 'completed', dueTime: ago(1440), createdAt: ago(4320), updatedAt: ago(1440), isOverdue: false },
  ],
};

export const DEMO_COMMUNICATIONS: Record<string, Communication[]> = {
  inc1: [
    { id: 'c1', incidentId: 'inc1', taskId: 't4', recipientType: 'traveller', recipientId: 'TRV-001', channel: 'phone', status: 'acknowledged', createdAt: ago(75), updatedAt: ago(60) },
    { id: 'c2', incidentId: 'inc1', recipientType: 'client', recipientId: 'acme-corp', channel: 'email', status: 'sent', createdAt: ago(90), updatedAt: ago(80) },
    { id: 'c3', incidentId: 'inc1', taskId: 't2', recipientType: 'traveller', recipientId: 'TRV-002', channel: 'sms', status: 'sent', createdAt: ago(70), updatedAt: ago(65) },
  ],
  inc2: [
    { id: 'c4', incidentId: 'inc2', taskId: 't8', recipientType: 'traveller', recipientId: 'TRV-004', channel: 'sms', status: 'acknowledged', createdAt: ago(1080), updatedAt: ago(1020) },
    { id: 'c5', incidentId: 'inc2', recipientType: 'client', recipientId: 'meridian-finance', channel: 'email', status: 'sent', createdAt: ago(1200), updatedAt: ago(1140) },
  ],
  inc3: [
    { id: 'c6', incidentId: 'inc3', taskId: 't9', recipientType: 'traveller', recipientId: 'TRV-006', channel: 'chat', status: 'acknowledged', createdAt: ago(3612), updatedAt: ago(3480) },
  ],
};

export const DEMO_AUDIT: Record<string, AuditLog[]> = {
  inc1: [
    { id: 'a5', incidentId: 'inc1', action: 'task_status_changed', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'task', targetId: 't1', metadata: { previousStatus: 'assigned', newStatus: 'in_progress' }, createdAt: ago(90) },
    { id: 'a4', incidentId: 'inc1', action: 'task_assigned', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'task', targetId: 't1', metadata: { agentId: 'u1', agentName: 'Alice Thornton' }, createdAt: ago(105) },
    { id: 'a3', incidentId: 'inc1', action: 'task_created', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'task', targetId: 't1', metadata: { title: 'Rebook all affected LHR flights', priority: 'critical' }, createdAt: ago(110) },
    { id: 'a2', incidentId: 'inc1', action: 'group_assigned', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'agent_group', targetId: 'g1', metadata: { groupName: 'Air Team' }, createdAt: ago(120) },
    { id: 'a1', incidentId: 'inc1', action: 'incident_created', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'incident', targetId: 'inc1', metadata: { severity: 'critical', status: 'open' }, createdAt: ago(120) },
  ],
  inc2: [
    { id: 'a7', incidentId: 'inc2', action: 'incident_updated', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'incident', targetId: 'inc2', metadata: { previousStatus: 'open', newStatus: 'monitoring' }, createdAt: ago(360) },
    { id: 'a6', incidentId: 'inc2', action: 'incident_created', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'incident', targetId: 'inc2', metadata: { severity: 'medium', status: 'open' }, createdAt: ago(1440) },
  ],
  inc3: [
    { id: 'a9', incidentId: 'inc3', action: 'incident_updated', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'incident', targetId: 'inc3', metadata: { previousStatus: 'open', newStatus: 'resolved' }, createdAt: ago(1440) },
    { id: 'a8', incidentId: 'inc3', action: 'incident_created', actorId: 'u1', actorName: 'Alice Thornton', targetType: 'incident', targetId: 'inc3', metadata: { severity: 'low', status: 'open' }, createdAt: ago(4320) },
  ],
};

export const DEMO_SOURCES: Record<string, IncidentSource[]> = {
  inc1: [
    {
      id: 'src1',
      incidentId: 'inc1',
      sourceName: 'Riskline',
      sourceUrl: 'https://www.riskline.com/alerts/uk-storm-ciara-heathrow-cancellations',
      aiSummary: 'Storm Ciara is causing widespread flight cancellations at London Heathrow. Over 200 departures have been grounded since early morning, with wind gusts exceeding 80 mph. Airlines are offering free rebooking for affected passengers. Disruption is expected to continue through the next 24 hours as the storm tracks northeast across the UK.',
      createdAt: ago(115),
    },
    {
      id: 'src2',
      incidentId: 'inc1',
      sourceName: 'BBC News',
      sourceUrl: 'https://www.bbc.co.uk/news/uk-storm-ciara-travel-disruption',
      aiSummary: 'BBC reports that Heathrow Airport has cancelled over 200 flights due to Storm Ciara. Passengers are stranded in terminals with limited hotel availability nearby. The Met Office has issued an amber weather warning for wind across southern England. Ground transport links to the airport are also experiencing delays.',
      createdAt: ago(100),
    },
    {
      id: 'src3',
      incidentId: 'inc1',
      sourceName: 'UK FCDO',
      sourceUrl: 'https://www.gov.uk/foreign-travel-advice/united-kingdom/storm-ciara',
      aiSummary: 'The UK Foreign, Commonwealth and Development Office advises travellers to check with their airline before heading to the airport. Heathrow operations are severely impacted by Storm Ciara. Travellers should expect significant delays and cancellations across all terminals. The FCDO recommends having contingency plans for accommodation and onward travel.',
      createdAt: ago(90),
    },
  ],
  inc2: [
    {
      id: 'src4',
      incidentId: 'inc2',
      sourceName: 'Reuters',
      sourceUrl: 'https://www.reuters.com/world/europe/france-rail-strike-eurostar-disruption',
      aiSummary: 'French rail workers have launched a 48-hour strike affecting Eurostar and domestic SNCF services. Approximately 60% of Eurostar departures from Paris Gare du Nord have been cancelled. The strike is in response to proposed pension reforms. Thalys services to Brussels and Amsterdam are operating a reduced timetable but remain available as an alternative route.',
      createdAt: ago(1320),
    },
    {
      id: 'src5',
      incidentId: 'inc2',
      sourceName: 'X/Twitter',
      sourceUrl: 'https://x.com/eurostar/status/paris-strike-update',
      aiSummary: 'Multiple traveller reports on X confirm long queues at Gare du Nord with limited Eurostar staff available. Some passengers report being redirected to bus replacement services to Calais. Eurostar official account advises passengers to delay travel if possible and check their app for real-time updates on service availability.',
      createdAt: ago(1200),
    },
    {
      id: 'src6',
      incidentId: 'inc2',
      sourceName: 'BBC News',
      sourceUrl: 'https://www.bbc.co.uk/news/world-europe-paris-rail-strike',
      aiSummary: 'BBC reports that the French rail strike is entering its second day with no resolution in sight. Eurostar has cancelled the majority of its Paris-London services. Passengers with bookings are being offered free exchanges for travel dates after the strike period. Alternative cross-Channel options including ferry services are experiencing high demand.',
      createdAt: ago(1080),
    },
  ],
};

export const DEMO_INTERNAL_MESSAGES: Record<string, InternalMessage[]> = {
  inc1: [
    {
      id: 'msg1',
      incidentId: 'inc1',
      senderId: 'u1',
      senderName: 'Alice Thornton',
      recipientType: 'agent',
      recipientId: 'u2',
      body: 'Ben, please prioritise the meal vouchers — passengers have been waiting over 2 hours.',
      createdAt: ago(90),
    },
    {
      id: 'msg2',
      incidentId: 'inc1',
      senderId: 'u1',
      senderName: 'Alice Thornton',
      recipientType: 'group',
      recipientId: 'g1',
      body: 'Air Team: Storm Ciara update — all BA flights cancelled until 18:00 UTC. Focus on rebooking to alternative carriers.',
      createdAt: ago(60),
    },
    {
      id: 'msg3',
      incidentId: 'inc1',
      senderId: 'u1',
      senderName: 'Alice Thornton',
      recipientType: 'agent',
      recipientId: 'u2',
      body: 'Update: Heathrow lounges are now offering complimentary refreshments. Coordinate with lounge staff.',
      createdAt: ago(45),
    },
  ],
};
