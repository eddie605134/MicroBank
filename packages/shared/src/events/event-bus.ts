import { signal } from '@angular/core';

/**
 * Cross-remote event bus.
 *
 * Implemented with Angular signals rather than CustomEvent: this package is
 * federated as a singleton, so a plain module-level signal is already shared
 * by every remote, is fully typed, and integrates with OnPush/zoneless change
 * detection for free (no manual dispatch/listen + ChangeDetectorRef dance).
 * The trade-off (documented in the DEVLOG): it only works between Angular
 * remotes sharing this module — fine for MicroBank, where all remotes are
 * Angular; a polyglot setup would want CustomEvent on `window` instead.
 */

export interface MicroBankEvents {
  /** emitted by mfe-transfers after a transfer completes */
  'transfer:completed': {
    fromAccountId: string;
    amount: number;
    newBalance: number;
    at: string;
  };
}

type EventKey = keyof MicroBankEvents;

interface Envelope<K extends EventKey = EventKey> {
  readonly type: K;
  readonly payload: MicroBankEvents[K];
  /** monotonically increasing — lets consumers distinguish repeat emissions */
  readonly seq: number;
}

const lastEvent = signal<Envelope | null>(null);
let seq = 0;

export function emitEvent<K extends EventKey>(type: K, payload: MicroBankEvents[K]): void {
  lastEvent.set({ type, payload, seq: ++seq });
}

/** Readonly signal holding the latest event envelope (null until first emit). */
export const latestEvent = lastEvent.asReadonly();

/**
 * Returns the latest event of the given type, or null. Consumers typically
 * wrap this in `effect()` / `computed()` and react when `seq` changes.
 */
export function selectEvent<K extends EventKey>(type: K): Envelope<K> | null {
  const e = lastEvent();
  return e && e.type === type ? (e as Envelope<K>) : null;
}
