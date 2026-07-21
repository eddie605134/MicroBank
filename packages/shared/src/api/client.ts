import type { ErrorCode, ErrorResponse, TokenPair } from '../contracts';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  setSession,
  updateAccessToken,
} from '../auth/auth-store';

/**
 * Minimal fetch-based API client shared (as a federation singleton) by the
 * shell and every remote: one place for the base URL, the bearer header,
 * unified error parsing, and the 401 → refresh → retry-once dance.
 *
 * Deliberately not Angular HttpClient: remotes would each need their own
 * interceptor wiring, while a plain module gives every micro-frontend the
 * exact same behaviour for free through the singleton share.
 */
export const API_BASE =
  (globalThis as { __MICROBANK_API_BASE__?: string }).__MICROBANK_API_BASE__ ??
  'http://localhost:3001';

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details: unknown[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** internal: prevents infinite refresh loops */
  skipRefresh?: boolean;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = new URL(path, API_BASE);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers['authorization'] = `Bearer ${token}`;
  if (options.body !== undefined) headers['content-type'] = 'application/json';

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401 && !options.skipRefresh && getRefreshToken()) {
    const refreshed = await tryRefresh();
    if (refreshed) return apiFetch<T>(path, { ...options, skipRefresh: true });
    clearSession();
  }

  if (response.status === 204) return undefined as T;

  const payload = (await response.json().catch(() => null)) as
    | (ErrorResponse & Record<string, unknown>)
    | null;

  if (!response.ok) {
    const err = payload?.error;
    throw new ApiClientError(
      response.status,
      err?.code ?? 'INTERNAL',
      err?.message ?? `Request failed with status ${response.status}`,
      err?.details ?? [],
    );
  }
  return payload as T;
}

async function tryRefresh(): Promise<boolean> {
  try {
    const tokens = await apiFetch<TokenPair>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: getRefreshToken() },
      skipRefresh: true,
    });
    updateAccessToken(tokens.accessToken);
    return true;
  } catch {
    return false;
  }
}

export async function login(username: string, password: string, otp: string): Promise<TokenPair> {
  const tokens = await apiFetch<TokenPair>('/auth/login', {
    method: 'POST',
    body: { username, password, otp },
    skipRefresh: true,
  });
  setSession(tokens);
  return tokens;
}

export function logout(): void {
  clearSession();
}
