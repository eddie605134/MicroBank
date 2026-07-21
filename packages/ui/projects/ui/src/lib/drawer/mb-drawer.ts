import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'mb-drawer',
  template: `
    @if (open()) {
      <div class="mb-drawer-backdrop" (click)="close()" aria-hidden="true"></div>
      <aside
        class="mb-drawer-panel"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
        (keydown.escape)="close()"
        tabindex="-1"
      >
        <header class="mb-drawer-header">
          <h3>{{ title() }}</h3>
          <button type="button" class="mb-drawer-close" (click)="close()" aria-label="關閉">✕</button>
        </header>
        <div class="mb-drawer-body">
          <ng-content />
        </div>
      </aside>
    }
  `,
  styles: `
    .mb-drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgb(15 23 42 / 0.4);
      z-index: 40;
    }
    .mb-drawer-panel {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: min(28rem, 100vw);
      background: var(--color-mb-surface, #fff);
      box-shadow: -8px 0 24px rgb(15 23 42 / 0.12);
      z-index: 50;
      display: flex;
      flex-direction: column;
      animation: mb-drawer-in 160ms ease-out;
    }
    @keyframes mb-drawer-in {
      from { transform: translateX(1.5rem); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    .mb-drawer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--color-mb-border, #e2e8f0);
    }
    .mb-drawer-header h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    .mb-drawer-close {
      font: inherit;
      background: none;
      border: none;
      cursor: pointer;
      color: var(--color-mb-muted, #64748b);
      font-size: 1rem;
    }
    .mb-drawer-body { padding: 1.25rem; overflow-y: auto; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbDrawer {
  readonly open = model(false);
  readonly title = input.required<string>();

  close(): void {
    this.open.set(false);
  }
}
