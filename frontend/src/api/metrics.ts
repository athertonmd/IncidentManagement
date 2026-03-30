import type { AgentPerformance, GroupPerformance, AgentWorkload, GroupWorkload } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createMetricsApi(fetch: ApiFetch) {
  return {
    agentPerformance(): Promise<AgentPerformance[]> {
      return fetch('/metrics/agents').then((r) => handleResponse<AgentPerformance[]>(r));
    },

    groupPerformance(): Promise<GroupPerformance[]> {
      return fetch('/metrics/groups').then((r) => handleResponse<GroupPerformance[]>(r));
    },

    agentWorkload(): Promise<AgentWorkload[]> {
      return fetch('/metrics/agents/workload').then((r) => handleResponse<AgentWorkload[]>(r));
    },

    groupWorkload(): Promise<GroupWorkload[]> {
      return fetch('/metrics/groups/workload').then((r) => handleResponse<GroupWorkload[]>(r));
    },
  };
}
