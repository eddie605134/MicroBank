import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-transfers-home',
  template: `
    <section style="padding: 2rem">
      <h2>轉帳中心（mfe-transfers）</h2>
      <p>Remote loaded via Native Federation ✅ — 功能將於階段 6 實作。</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
