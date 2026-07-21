import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-admin-home',
  template: `
    <section style="padding: 2rem">
      <h2>行員後台（mfe-admin）</h2>
      <p>Remote loaded via Native Federation ✅ — 功能將於階段 7 實作。</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
