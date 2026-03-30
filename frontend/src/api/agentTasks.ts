import type { AgentTasksIncident } from '../context/ApiContext.js';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createAgentTasksApi(fetch: ApiFetch) {
  return {
    list(agentId: string): Promise<AgentTasksIncident[]> {
      return fetch(`/agents/${agentId}/tasks`).then((r) => handleResponse<AgentTasksIncident[]>(r));
    },
  };
}
