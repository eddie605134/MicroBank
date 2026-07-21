import { ChangeDetectionStrategy, Component, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MbButton } from '../button/mb-button';

/**
 * Second-step confirmation dialog. When `requireReason` is set (admin
 * operations that must be audited), the confirm button stays disabled until
 * a reason is entered, and the reason is emitted with the confirmation.
 */
@Component({
  selector: 'mb-confirm-dialog',
  imports: [FormsModule, MbButton],
  template: `
    @if (open()) {
      <div class="mb-dialog-backdrop" aria-hidden="true"></div>
      <div class="mb-dialog" role="alertdialog" aria-modal="true" [attr.aria-label]="title()">
        <h3>{{ title() }}</h3>
        <p>{{ message() }}</p>
        @if (requireReason()) {
          <textarea
            [ngModel]="reason()"
            (ngModelChange)="reason.set($event)"
            rows="2"
            placeholder="請輸入操作原因（將寫入稽核紀錄）"
          ></textarea>
        }
        <footer>
          <button mb-button variant="secondary" type="button" (click)="onCancel()">取消</button>
          <button
            mb-button
            [variant]="tone() === 'danger' ? 'danger' : 'primary'"
            type="button"
            [disabled]="requireReason() && !reason().trim()"
            (click)="onConfirm()"
          >
            {{ confirmLabel() }}
          </button>
        </footer>
      </div>
    }
  `,
  styles: `
    .mb-dialog-backdrop { position: fixed; inset: 0; background: rgb(15 23 42 / 0.4); z-index: 60; }
    .mb-dialog {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: min(26rem, calc(100vw - 2rem));
      background: var(--color-mb-surface, #fff);
      border-radius: var(--radius-mb-lg, 0.75rem);
      padding: 1.5rem;
      z-index: 70;
      box-shadow: 0 16px 48px rgb(15 23 42 / 0.2);
    }
    h3 { margin: 0 0 0.5rem; font-size: 1.05rem; }
    p { margin: 0 0 1rem; color: var(--color-mb-muted, #64748b); font-size: 0.9rem; }
    textarea {
      width: 100%;
      box-sizing: border-box;
      font: inherit;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-mb-border, #e2e8f0);
      border-radius: var(--radius-mb, 0.5rem);
      margin-bottom: 1rem;
    }
    footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbConfirmDialog {
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('確認');
  readonly tone = input<'primary' | 'danger'>('primary');
  readonly requireReason = input(false);

  readonly confirmed = output<string | null>();
  readonly cancelled = output<void>();

  protected readonly reason = signal('');

  protected onConfirm(): void {
    this.confirmed.emit(this.requireReason() ? this.reason().trim() : null);
    this.reason.set('');
    this.open.set(false);
  }

  protected onCancel(): void {
    this.cancelled.emit();
    this.reason.set('');
    this.open.set(false);
  }
}
