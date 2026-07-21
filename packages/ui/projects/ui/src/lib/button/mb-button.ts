import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type MbButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

@Component({
  selector: 'button[mb-button], a[mb-button]',
  template: `
    @if (loading()) {
      <span class="mb-btn-spinner" aria-hidden="true"></span>
    }
    <ng-content />
  `,
  host: {
    '[class]': 'hostClasses()',
    '[attr.disabled]': 'disabled() || loading() ? true : null',
    '[attr.aria-busy]': 'loading() || null',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      font: inherit;
      font-weight: 500;
      border: 1px solid transparent;
      border-radius: var(--radius-mb, 0.5rem);
      cursor: pointer;
      text-decoration: none;
      transition: background-color 120ms ease, border-color 120ms ease;
      padding: 0.5rem 1rem;
    }
    :host(.mb-btn-sm) { padding: 0.25rem 0.75rem; font-size: 0.875rem; }
    :host([disabled]) { opacity: 0.55; cursor: not-allowed; }
    :host(.mb-btn-primary) { background: var(--color-mb-primary, #2563eb); color: #fff; }
    :host(.mb-btn-primary:hover:not([disabled])) { background: var(--color-mb-primary-strong, #1d4ed8); }
    :host(.mb-btn-secondary) {
      background: var(--color-mb-surface, #fff);
      color: var(--color-mb-ink, #1e293b);
      border-color: var(--color-mb-border, #e2e8f0);
    }
    :host(.mb-btn-secondary:hover:not([disabled])) { background: var(--color-mb-primary-soft, #eff6ff); }
    :host(.mb-btn-danger) { background: var(--color-mb-danger, #dc2626); color: #fff; }
    :host(.mb-btn-ghost) { background: transparent; color: var(--color-mb-primary, #2563eb); }
    .mb-btn-spinner {
      width: 0.9em;
      height: 0.9em;
      border: 2px solid currentColor;
      border-top-color: transparent;
      border-radius: 9999px;
      animation: mb-btn-spin 0.7s linear infinite;
    }
    @keyframes mb-btn-spin { to { transform: rotate(360deg); } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbButton {
  readonly variant = input<MbButtonVariant>('primary');
  readonly size = input<'md' | 'sm'>('md');
  readonly disabled = input(false);
  readonly loading = input(false);

  protected readonly hostClasses = computed(
    () => `mb-btn-${this.variant()}${this.size() === 'sm' ? ' mb-btn-sm' : ''}`,
  );
}
