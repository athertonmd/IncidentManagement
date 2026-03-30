import type { Communication, CommunicationStatus, Channel, RecipientType } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createCommunicationsApi(fetch: ApiFetch) {
  return {
    list(incidentId: string): Promise<Communication[]> {
      return fetch(`/incidents/${incidentId}/communications`).then((r) => handleResponse<Communication[]>(r));
    },

    create(incidentId: string, body: { recipientType: RecipientType; recipientId: string; channel: Channel; taskId?: string }): Promise<Communication> {
      return fetch(`/incidents/${incidentId}/communications`, { method: 'POST', body: JSON.stringify(body) }).then((r) => handleResponse<Communication>(r));
    },

    update(incidentId: string, commId: string, body: { status: CommunicationStatus }): Promise<Communication> {
      return fetch(`/incidents/${incidentId}/communications/${commId}`, { method: 'PATCH', body: JSON.stringify(body) }).then((r) => handleResponse<Communication>(r));
    },
  };
}
