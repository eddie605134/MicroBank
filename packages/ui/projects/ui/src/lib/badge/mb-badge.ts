import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type MbBadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

@Component({
  selector: 'mb-badge',
  template: `<ng-content />`,
  host: { '[class]': '"mb-badge-" + tone()' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      padding: 0.125rem 0.625rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.25rem;
    }
    :host(.mb-badge-neutral) { background: var(--color-mb-border, #e2e8f0); color: var(--color-mb-ink, #1e293b); }
    :host(.mb-badge-success) { background: color-mix(in oklab, var(--color-mb-success, #16a34a) 15%, white); color: var(--color-mb-success, #16a34a); }
    :host(.mb-badge-warning) { background: color-mix(in oklab, var(--color-mb-warning, #d97706) 18%, white); color: color-mix(in oklab, var(--color-mb-warning, #d97706) 80%, black); }
    :host(.mb-badge-danger) { background: var(--color-mb-danger-soft, #fef2f2); color: var(--color-mb-danger, #dc2626); }
    :host(.mb-badge-info) { background: var(--color-mb-primary-soft, #eff6ff); color: var(--color-mb-primary, #2563eb); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbBadge {
  readonly tone = input<MbBadgeTone>('neutral');
}
