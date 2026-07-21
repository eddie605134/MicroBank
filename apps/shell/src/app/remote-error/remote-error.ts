import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Routes } from '@angular/router';
import { MbErrorCard } from '@microbank/ui';

/**
 * Fallback shown when a remote fails to load. The shell and the other
 * remotes keep working; retry re-navigates with a full reload so the
 * failed loadChildren result (cached by the router for the session) is
 * fetched again from the manifest URL.
 */
@Component({
  selector: 'app-remote-error',
  imports: [MbErrorCard],
  template: `
    <div class="wrap">
      <mb-error-card
        title="這個區塊暫時無法使用"
        [message]="'模組「' + remoteName() + '」載入失敗，其餘功能不受影響。'"
        (retry)="retry()"
      />
    </div>
  `,
  styles: `
    .wrap { margin: 2rem; max-width: 36rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemoteError {
  readonly remoteName = input.required<string>();

  retry(): void {
    window.location.reload();
  }
}

export function remoteErrorRoutes(remoteName: string): Routes {
  return [
    {
      path: '**',
      component: RemoteError,
      data: { remoteName },
    },
  ];
}
