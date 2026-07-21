import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MbBadge, MbCard } from '@microbank/ui';
import { authState } from '@microbank/shared/auth';

@Component({
  selector: 'app-accounts-home',
  imports: [MbCard, MbBadge],
  template: `
    <section class="p-8">
      <mb-card title="帳戶總覽（mfe-accounts）">
        <p class="mb-2">Remote loaded via Native Federation ✅ — 功能將於階段 5 實作。</p>
        <mb-badge [tone]="auth.isAuthenticated() ? 'success' : 'neutral'">
          {{ auth.isAuthenticated() ? '已登入' : '未登入' }}
        </mb-badge>
      </mb-card>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly auth = authState;
}
