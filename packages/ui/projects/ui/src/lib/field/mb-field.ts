import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Wraps a projected form control with a label, hint, and error message. */
@Component({
  selector: 'mb-field',
  template: `
    <label class="mb-field-label">
      <span class="mb-field-label-text">
        {{ label() }}
        @if (required()) {
          <span class="mb-field-required" aria-hidden="true">*</span>
        }
      </span>
      <ng-content />
    </label>
    @if (error()) {
      <p class="mb-field-error" role="alert">{{ error() }}</p>
    } @else if (hint()) {
      <p class="mb-field-hint">{{ hint() }}</p>
    }
  `,
  styles: `
    :host { display: block; }
    .mb-field-label { display: block; }
    .mb-field-label-text {
      display: block;
      margin-bottom: 0.375rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-mb-ink, #1e293b);
    }
    .mb-field-required { color: var(--color-mb-danger, #dc2626); }
    .mb-field-error { margin: 0.375rem 0 0; font-size: 0.8125rem; color: var(--color-mb-danger, #dc2626); }
    .mb-field-hint { margin: 0.375rem 0 0; font-size: 0.8125rem; color: var(--color-mb-muted, #64748b); }
    :host ::ng-deep input, :host ::ng-deep select, :host ::ng-deep textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 0.5rem 0.75rem;
      font: inherit;
      color: var(--color-mb-ink, #1e293b);
      background: var(--color-mb-surface, #fff);
      border: 1px solid var(--color-mb-border, #e2e8f0);
      border-radius: var(--radius-mb, 0.5rem);
    }
    :host ::ng-deep input:focus-visible,
    :host ::ng-deep select:focus-visible,
    :host ::ng-deep textarea:focus-visible {
      outline: 2px solid var(--color-mb-primary, #2563eb);
      outline-offset: 1px;
      border-color: var(--color-mb-primary, #2563eb);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbField {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly required = input(false);
}
