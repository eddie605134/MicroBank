import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-accounts-home',
  template: `
    <section style="padding: 2rem">
      <h2>帳戶總覽（mfe-accounts）</h2>
      <p>Remote loaded via Native Federation ✅ — 功能將於階段 5 實作。</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
