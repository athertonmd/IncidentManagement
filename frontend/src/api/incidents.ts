import type { Incident, Severity, IncidentStatus } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

export interface IncidentDetail extends Incident {
  clients: { id: string; clientName: string }[];
  travellers: { id: string; travellerName: string; travellerRef: string | null }[];
}

export interface IncidentFilters {
  status?: IncidentStatus;
  severity?: Severity;
  region?: string;
  search?: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createIncidentsApi(fetch: ApiFetch) {
  return {
    list(filters?: IncidentFilters): Promise<Incident[]> {
      const params = new URLSearchParams();
      if (filters?.status) params.set('status', filters.status);
      if (filters?.severity) params.set('severity', filters.severity);
      if (filters?.region) params.set('region', filters.region);
      if (filters?.search) params.set('search', filters.search);
      const qs = params.toString();
      return fetch(`/incidents${qs ? `?${qs}` : ''}`).then((r) => handleResponse<Incident[]>(r));
    },

    get(id: string): Promise<IncidentDetail> {
      return fetch(`/incidents/${id}`).then((r) => handleResponse<IncidentDetail>(r));
    },

    create(body: { title: string; severity: Severity; region: string; clients: string[] }): Promise<Incident> {
      return fetch('/incidents', { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<Incident>(r));
    },

    update(id: string, body: { status?: IncidentStatus; severity?: Severity }): Promise<Incident> {
      return fetch(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }).then((r) => handleResponse<Incident>(r));
    },

    addTraveller(id: string, body: { travellerName: string; travellerRef?: string }) {
      return fetch(`/incidents/${id}/travellers`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<{ id: string; travellerName: string; travellerRef: string | null }>(r));
    },

    removeTraveller(id: string, travellerId: string): Promise<void> {
      return fetch(`/incidents/${id}/travellers/${travellerId}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(`Failed: ${r.status}`); });
    },

    addClient(id: string, body: { clientName: string }) {
      return fetch(`/incidents/${id}/clients`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<{ id: string; clientName: string }>(r));
    },

    removeClient(id: string, clientId: string): Promise<void> {
      return fetch(`/incidents/${id}/clients/${clientId}`, { method: 'DELETE' }).then((r) => { if (!r.ok) throw new Error(`Failed: ${r.status}`); });
    },
  };
}
