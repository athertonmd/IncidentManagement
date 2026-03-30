import type { IncidentSource } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createSourcesApi(fetch: ApiFetch) {
  return {
    list(incidentId: string): Promise<IncidentSource[]> {
      return fetch(`/incidents/${incidentId}/sources`).then((r) => handleResponse<IncidentSource[]>(r));
    },

    create(incidentId: string, body: { sourceName: string; sourceUrl: string; aiSummary: string }): Promise<IncidentSource> {
      return fetch(`/incidents/${incidentId}/sources`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<IncidentSource>(r));
    },

    update(incidentId: string, sourceId: string, body: { sourceName?: string; sourceUrl?: string; aiSummary?: string }): Promise<IncidentSource> {
      return fetch(`/incidents/${incidentId}/sources/${sourceId}`, { method: 'PATCH', body: JSON.stringify(body) }).then((r) => handleResponse<IncidentSource>(r));
    },

    remove(incidentId: string, sourceId: string): Promise<void> {
      return fetch(`/incidents/${incidentId}/sources/${sourceId}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(`Failed: ${r.status}`); });
    },
  };
}
