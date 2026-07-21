import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'mb-card',
  template: `
    @if (title()) {
      <header class="mb-card-header">
        <h3>{{ title() }}</h3>
        <ng-content select="[mb-card-actions]" />
      </header>
    }
    <div class="mb-card-body">
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
      background: var(--color-mb-surface, #fff);
      border: 1px solid var(--color-mb-border, #e2e8f0);
      border-radius: var(--radius-mb-lg, 0.75rem);
    }
    .mb-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--color-mb-border, #e2e8f0);
    }
    .mb-card-header h3 {
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--color-mb-ink, #1e293b);
    }
    .mb-card-body { padding: 1.25rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbCard {
  readonly title = input<string>();
}
