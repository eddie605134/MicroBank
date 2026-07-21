import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MbButton } from '../button/mb-button';

/** Degradation card used when a remote or a data request fails. */
@Component({
  selector: 'mb-error-card',
  imports: [MbButton],
  template: `
    <section class="mb-error" role="alert">
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      <button mb-button variant="secondary" type="button" (click)="retry.emit()">重試</button>
    </section>
  `,
  styles: `
    .mb-error {
      padding: 2rem;
      border: 1px solid color-mix(in oklab, var(--color-mb-danger, #dc2626) 30%, white);
      border-radius: var(--radius-mb-lg, 0.75rem);
      background: var(--color-mb-danger-soft, #fef2f2);
    }
    h3 { margin: 0 0 0.5rem; color: var(--color-mb-danger, #dc2626); font-size: 1rem; }
    p { margin: 0 0 1rem; color: var(--color-mb-ink, #1e293b); font-size: 0.9rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbErrorCard {
  readonly title = input('這個區塊暫時無法使用');
  readonly message = input('載入失敗，請稍後再試。');
  readonly retry = output<void>();
}
