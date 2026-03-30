import type { InternalMessage } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createMessagesApi(fetch: ApiFetch) {
  return {
    list(incidentId: string, filters?: { recipientType?: string; recipientId?: string }): Promise<InternalMessage[]> {
      const params = new URLSearchParams();
      if (filters?.recipientType) params.set('recipientType', filters.recipientType);
      if (filters?.recipientId) params.set('recipientId', filters.recipientId);
      const qs = params.toString();
      return fetch(`/incidents/${incidentId}/messages${qs ? `?${qs}` : ''}`).then((r) => handleResponse<InternalMessage[]>(r));
    },

    create(incidentId: string, body: { recipientType: string; recipientId: string; body: string }): Promise<InternalMessage> {
      return fetch(`/incidents/${incidentId}/messages`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<InternalMessage>(r));
    },
  };
}
