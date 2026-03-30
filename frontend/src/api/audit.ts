import type { AuditLog } from '@incident-manager/shared';

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function createAuditApi(fetch: ApiFetch) {
  return {
    list(incidentId: string): Promise<AuditLog[]> {
      return fetch(`/incidents/${incidentId}/audit`).then((r) => handleResponse<AuditLog[]>(r));
    },
  };
}
