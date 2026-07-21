import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'mb-spinner',
  template: `<span class="mb-spin" [style.width.px]="size()" [style.height.px]="size()" role="status" aria-label="載入中"></span>`,
  styles: `
    :host { display: inline-flex; }
    .mb-spin {
      border: 3px solid var(--color-mb-border, #e2e8f0);
      border-top-color: var(--color-mb-primary, #2563eb);
      border-radius: 9999px;
      animation: mb-spin 0.8s linear infinite;
    }
    @keyframes mb-spin { to { transform: rotate(360deg); } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbSpinner {
  readonly size = input(24);
}
