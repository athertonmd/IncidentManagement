import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext.js';

const BASE_URL = '/api';

export function useApiFetch() {
  const { getAccessToken, logout } = useAuth();

  const apiFetch = useCallback(async (path: string, init?: RequestInit): Promise<Response> => {
    const token = getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string> ?? {}),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

    if (res.status === 401) {
      logout();
      window.location.href = '/login';
    }

    return res;
  }, [getAccessToken, logout]);

  return apiFetch;
}
