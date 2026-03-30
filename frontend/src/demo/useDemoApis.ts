/**
 * Returns the same API factory results as the real API modules,
 * but backed by the in-memory demo store instead of HTTP calls.
 */
import { store } from './store.js';
import type { IncidentFilters } from '../api/incidents.js';
import type { TaskStatus, Severity } from '@incident-manager/shared';

// Wrap a sync value in a resolved promise to match the async API shape
const ok = <T>(v: T): Promise<T> => Promise.resolve(v);
const fail = (msg: string): Promise<never> => Promise.reject(new Error(msg));

export function useDemoApis() {
  const incidentsApi = {
    list: (filters?: IncidentFilters) => ok(store.incidents.list(filters)),
    get: (id: string) => { try { return ok(store.incidents.get(id)); } catch (e) { return fail(String(e)); } },
    create: (body: { title: string; severity: Severity; region: string; clients: string[] }) => ok(store.incidents.create(body)),
    update: (id: string, body: { status?: import('@incident-manager/shared').IncidentStatus; severity?: Severity }) => ok(store.incidents.update(id, body)),
    addTraveller: (_id: string, body: { travellerName: string; travellerRef?: string }) => ok({ id: `demo-tr-${Date.now()}`, travellerName: body.travellerName, travellerRef: body.travellerRef ?? null }),
    removeTraveller: () => ok(undefined as void),
    addClient: (_id: string, body: { clientName: string }) => ok({ id: `demo-cl-${Date.now()}`, clientName: body.clientName }),
    removeClient: () => ok(undefined as void),
  };

  const tasksApi = {
    list: (incidentId: string) => ok(store.tasks.list(incidentId)),
    create: (incidentId: string, body: { title: string; priority: Severity; groupId: string; description?: string; agentId?: string; dueTime?: string }) => ok(store.tasks.create(incidentId, body)),
    update: (incidentId: string, taskId: string, body: { status?: TaskStatus; agentId?: string; groupId?: string }) => ok(store.tasks.update(incidentId, taskId, body)),
  };

  const communicationsApi = {
    list: (incidentId: string) => ok(store.communications.list(incidentId)),
    create: () => ok(undefined as unknown as import('@incident-manager/shared').Communication),
    update: (incidentId: string, commId: string, body: { status: import('@incident-manager/shared').CommunicationStatus }) => ok(store.communications.update(incidentId, commId, body)),
  };

  const auditApi = {
    list: (incidentId: string) => ok(store.audit.list(incidentId)),
  };

  const groupsApi = {
    list: () => ok(store.groups.list()),
    create: (body: { name: string }) => ok(store.groups.create(body)),
    listAgents: (groupId: string) => ok(store.groups.listAgents(groupId)),
    addAgent: () => ok(undefined as unknown),
    removeAgent: (groupId: string, agentId: string) => { store.groups.removeAgent(groupId, agentId); return ok(undefined as void); },
    listForIncident: (incidentId: string) => ok(store.groups.listForIncident(incidentId)),
    assignToIncident: () => ok(undefined as unknown),
    removeFromIncident: () => ok(undefined as void),
  };

  const sourcesApi = {
    list: (incidentId: string) => ok(store.sources.list(incidentId)),
    create: (incidentId: string, body: { sourceName: string; sourceUrl: string; aiSummary: string }) => ok(store.sources.create(incidentId, body)),
    update: (incidentId: string, sourceId: string, body: { sourceName?: string; sourceUrl?: string; aiSummary?: string }) => ok(store.sources.update(incidentId, sourceId, body)),
    remove: (incidentId: string, sourceId: string) => { store.sources.remove(incidentId, sourceId); return ok(undefined as void); },
  };

  const messagesApi = {
    list: (incidentId: string, filters?: { recipientType?: string; recipientId?: string }) => ok(store.messages.list(incidentId, filters)),
    create: (incidentId: string, body: { recipientType: string; recipientId: string; body: string }) => ok(store.messages.create(incidentId, body)),
  };

  const agentTasksApi = {
    list: (agentId: string) => ok(store.agentTasks.list(agentId)),
  };

  return { incidentsApi, tasksApi, communicationsApi, auditApi, groupsApi, sourcesApi, messagesApi, agentTasksApi, metricsApi: {
    agentPerformance: () => ok(store.metrics.agentPerformance()),
    groupPerformance: () => ok(store.metrics.groupPerformance()),
    agentWorkload: () => ok(store.metrics.agentWorkload()),
    groupWorkload: () => ok(store.metrics.groupWorkload()),
  } };
}
