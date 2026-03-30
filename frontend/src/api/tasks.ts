import type { Task, TaskStatus, Severity } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

export interface TaskWithOverdue extends Task {
  isOverdue: boolean;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createTasksApi(fetch: ApiFetch) {
  return {
    list(incidentId: string): Promise<TaskWithOverdue[]> {
      return fetch(`/incidents/${incidentId}/tasks`).then((r) => handleResponse<TaskWithOverdue[]>(r));
    },

    create(incidentId: string, body: { title: string; priority: Severity; groupId: string; description?: string; agentId?: string; dueTime?: string }): Promise<TaskWithOverdue> {
      return fetch(`/incidents/${incidentId}/tasks`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<TaskWithOverdue>(r));
    },

    update(incidentId: string, taskId: string, body: { status?: TaskStatus; agentId?: string; groupId?: string; title?: string; description?: string; dueTime?: string | null }): Promise<TaskWithOverdue> {
      return fetch(`/incidents/${incidentId}/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(body) }).then((r) => handleResponse<TaskWithOverdue>(r));
    },
  };
}
