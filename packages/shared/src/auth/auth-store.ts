import { computed, signal } from '@angular/core';
import type { TokenPair, User } from '../contracts/auth';

/**
 * In-memory auth state shared between the shell and all remotes.
 *
 * This module is federated as a singleton, so every micro-frontend sees the
 * same instance. Tokens deliberately live in memory only (no localStorage):
 * an XSS payload cannot exfiltrate what it cannot reach via storage APIs,
 * and a full page reload simply requires logging in again — an acceptable
 * trade-off for a banking workbench.
 */
const accessTokenSig = signal<string | null>(null);
const refreshTokenSig = signal<string | null>(null);
const userSig = signal<User | null>(null);

export const authState = {
  user: userSig.asReadonly(),
  isAuthenticated: computed(() => userSig() !== null),
  isStaff: computed(() => userSig()?.role === 'staff'),
} as const;

export function setSession(tokens: TokenPair): void {
  accessTokenSig.set(tokens.accessToken);
  refreshTokenSig.set(tokens.refreshToken);
  userSig.set(tokens.user);
}

export function updateAccessToken(accessToken: string): void {
  accessTokenSig.set(accessToken);
}

export function clearSession(): void {
  accessTokenSig.set(null);
  refreshTokenSig.set(null);
  userSig.set(null);
}

export function getAccessToken(): string | null {
  return accessTokenSig();
}

export function getRefreshToken(): string | null {
  return refreshTokenSig();
}
