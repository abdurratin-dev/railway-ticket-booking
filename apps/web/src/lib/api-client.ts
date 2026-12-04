import { API_PREFIX, type ApiResponse } from '@parcelpro/shared';

/**
 * Single HTTP boundary for the web app — every API call goes through here
 * (docs/architecture.md §4). `credentials: 'include'` lets session cookies
 * travel with each request once authentication lands.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_PREFIX}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  const body = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !body.success) {
    throw new Error(body.message || `Request failed with status ${response.status}`);
  }
  return body;
}
