import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Routes } from '@angular/router';

/**
 * Fallback shown when a remote fails to load. The shell and the other
 * remotes keep working; retry re-navigates to the same URL with a full
 * reload so the manifest entry is fetched again.
 */
@Component({
  selector: 'app-remote-error',
  template: `
    <section class="remote-error">
      <h2>這個區塊暫時無法使用</h2>
      <p>模組「{{ remoteName() }}」載入失敗，其餘功能不受影響。</p>
      <button type="button" (click)="retry()">重試</button>
    </section>
  `,
  styles: `
    .remote-error {
      margin: 2rem;
      padding: 2rem;
      border: 1px solid #fecaca;
      border-radius: 0.5rem;
      background: #fef2f2;
      color: #991b1b;
    }
    button {
      margin-top: 1rem;
      padding: 0.5rem 1.25rem;
      border: 1px solid #991b1b;
      border-radius: 0.375rem;
      background: #fff;
      color: #991b1b;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemoteError {
  readonly remoteName = input.required<string>();

  retry(): void {
    // Full reload: Angular caches the failed loadChildren result for the
    // session, so a router re-navigation would keep showing this fallback.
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
