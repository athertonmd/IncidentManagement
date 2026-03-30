import React, { createContext, useContext } from 'react';
import type { IncidentFilters, IncidentDetail } from '../api/incidents.js';
import type { TaskWithOverdue } from '../api/tasks.js';
import type { GroupWithCount, IncidentGroup } from '../api/groups.js';
import type { Communication, AuditLog, Incident, Task, IncidentStatus, Severity, TaskStatus, CommunicationStatus, IncidentSource, AgentPerformance, GroupPerformance, AgentWorkload, GroupWorkload, InternalMessage } from '@incident-manager/shared';

export interface AgentTasksIncident {
  incident: {
    id: string;
    title: string;
    severity: Severity;
    status: IncidentStatus;
    region: string;
  };
  travellers: { id: string; travellerName: string; travellerRef: string | null }[];
  clients: { id: string; clientName: string }[];
  sources: IncidentSource[];
  tasks: TaskWithOverdue[];
  communications: Communication[];
}

// Minimal typed API surface used by pages
export interface AppApis {
  incidentsApi: {
    list(filters?: IncidentFilters): Promise<Incident[]>;
    get(id: string): Promise<IncidentDetail>;
    create(body: { title: string; severity: Severity; region: string; clients: string[] }): Promise<Incident>;
    update(id: string, body: { status?: IncidentStatus; severity?: Severity }): Promise<Incident>;
    addTraveller(id: string, body: { travellerName: string; travellerRef?: string }): Promise<{ id: string; travellerName: string; travellerRef: string | null }>;
    removeTraveller(id: string, travellerId: string): Promise<void>;
    addClient(id: string, body: { clientName: string }): Promise<{ id: string; clientName: string }>;
    removeClient(id: string, clientId: string): Promise<void>;
  };
  tasksApi: {
    list(incidentId: string): Promise<TaskWithOverdue[]>;
    create(incidentId: string, body: { title: string; priority: Severity; groupId: string; description?: string; agentId?: string; dueTime?: string }): Promise<TaskWithOverdue>;
    update(incidentId: string, taskId: string, body: { status?: TaskStatus; agentId?: string; groupId?: string; title?: string; description?: string; dueTime?: string | null }): Promise<TaskWithOverdue>;
  };
  communicationsApi: {
    list(incidentId: string): Promise<Communication[]>;
    create(incidentId: string, body: { recipientType: string; recipientId: string; channel: string; taskId?: string }): Promise<Communication>;
    update(incidentId: string, commId: string, body: { status: CommunicationStatus }): Promise<Communication>;
  };
  auditApi: {
    list(incidentId: string): Promise<AuditLog[]>;
  };
  groupsApi: {
    list(): Promise<GroupWithCount[]>;
    create(body: { name: string }): Promise<GroupWithCount>;
    listAgents(groupId: string): Promise<(import('@incident-manager/shared').Agent & { joinedAt: string })[]>;
    addAgent(groupId: string, body: { userId: string }): Promise<unknown>;
    removeAgent(groupId: string, agentId: string): Promise<void>;
    listForIncident(incidentId: string): Promise<IncidentGroup[]>;
    assignToIncident(incidentId: string, body: { groupId?: string; name?: string }): Promise<unknown>;
    removeFromIncident(incidentId: string, groupId: string): Promise<void>;
  };
  sourcesApi: {
    list(incidentId: string): Promise<IncidentSource[]>;
    create(incidentId: string, body: { sourceName: string; sourceUrl: string; aiSummary: string }): Promise<IncidentSource>;
    update(incidentId: string, sourceId: string, body: { sourceName?: string; sourceUrl?: string; aiSummary?: string }): Promise<IncidentSource>;
    remove(incidentId: string, sourceId: string): Promise<void>;
  };
  metricsApi: {
    agentPerformance(): Promise<AgentPerformance[]>;
    groupPerformance(): Promise<GroupPerformance[]>;
    agentWorkload(): Promise<AgentWorkload[]>;
    groupWorkload(): Promise<GroupWorkload[]>;
  };
  agentTasksApi: {
    list(agentId: string): Promise<AgentTasksIncident[]>;
  };
  messagesApi: {
    list(incidentId: string, filters?: { recipientType?: string; recipientId?: string }): Promise<InternalMessage[]>;
    create(incidentId: string, body: { recipientType: string; recipientId: string; body: string }): Promise<InternalMessage>;
  };
}

const ApiContext = createContext<AppApis | null>(null);

export function ApiProvider({ apis, children }: { apis: AppApis; children: React.ReactNode }) {
  return <ApiContext.Provider value={apis}>{children}</ApiContext.Provider>;
}

export function useApis(): AppApis {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error('useApis must be used within ApiProvider');
  return ctx;
}
