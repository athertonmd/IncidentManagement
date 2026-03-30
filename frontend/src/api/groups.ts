import type { AgentGroup, Agent } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

export interface GroupWithCount extends AgentGroup {
  memberCount: number;
}

export interface IncidentGroup {
  id: string;
  name: string;
  isReusable: boolean;
  assignedAt: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createGroupsApi(fetch: ApiFetch) {
  return {
    // Reusable group library
    list(): Promise<GroupWithCount[]> {
      return fetch('/groups').then((r) => handleResponse<GroupWithCount[]>(r));
    },

    create(body: { name: string }): Promise<GroupWithCount> {
      return fetch('/groups', { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<GroupWithCount>(r));
    },

    listAgents(groupId: string): Promise<(Agent & { joinedAt: string })[]> {
      return fetch(`/groups/${groupId}/agents`).then((r) => handleResponse<(Agent & { joinedAt: string })[]>(r));
    },

    addAgent(groupId: string, body: { userId: string }) {
      return fetch(`/groups/${groupId}/agents`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<unknown>(r));
    },

    removeAgent(groupId: string, agentId: string): Promise<void> {
      return fetch(`/groups/${groupId}/agents/${agentId}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(`Failed: ${r.status}`); });
    },

    // Incident group assignment
    listForIncident(incidentId: string): Promise<IncidentGroup[]> {
      return fetch(`/incidents/${incidentId}/groups`).then((r) => handleResponse<IncidentGroup[]>(r));
    },

    assignToIncident(incidentId: string, body: { groupId?: string; name?: string }) {
      return fetch(`/incidents/${incidentId}/groups`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<unknown>(r));
    },

    removeFromIncident(incidentId: string, groupId: string): Promise<void> {
      return fetch(`/incidents/${incidentId}/groups/${groupId}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(`Failed: ${r.status}`); });
    },
  };
}
