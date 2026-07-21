import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MbBadge } from './badge/mb-badge';
import { MbButton } from './button/mb-button';
import { MbCard } from './card/mb-card';
import { MbConfirmDialog } from './confirm-dialog/mb-confirm-dialog';
import { MbDrawer } from './drawer/mb-drawer';
import { MbErrorCard } from './error-card/mb-error-card';
import { MbField } from './field/mb-field';
import { MbCellDef, MbTable, type MbColumn } from './table/mb-table';

describe('MbButton', () => {
  @Component({
    imports: [MbButton],
    template: `<button mb-button variant="danger" [loading]="loading()">刪除</button>`,
  })
  class Host {
    loading = signal(false);
  }

  it('applies the variant class and disables while loading', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(btn.classList).toContain('mb-btn-danger');
    expect(btn.disabled).toBe(false);

    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(btn.disabled).toBe(true);
    expect(btn.querySelector('.mb-btn-spinner')).toBeTruthy();
  });
});

describe('MbCard / MbBadge / MbField / MbErrorCard', () => {
  @Component({
    imports: [MbCard, MbBadge, MbField, MbErrorCard],
    template: `
      <mb-card title="帳戶">
        <mb-badge tone="success">正常</mb-badge>
        <mb-field label="金額" [error]="err()">
          <input type="text" />
        </mb-field>
      </mb-card>
      <mb-error-card (retry)="retried = true" />
    `,
  })
  class Host {
    err = signal<string | null>(null);
    retried = false;
  }

  it('renders title, badge tone, field error, and emits retry', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.mb-card-header h3')?.textContent).toContain('帳戶');
    expect(el.querySelector('mb-badge')?.classList).toContain('mb-badge-success');
    expect(el.querySelector('.mb-field-error')).toBeNull();

    fixture.componentInstance.err.set('必填');
    await fixture.whenStable();
    expect(el.querySelector('.mb-field-error')?.textContent).toContain('必填');

    (el.querySelector('mb-error-card button') as HTMLButtonElement).click();
    expect(fixture.componentInstance.retried).toBe(true);
  });
});

describe('MbTable', () => {
  @Component({
    imports: [MbTable, MbCellDef],
    template: `
      <mb-table
        [columns]="columns"
        [rows]="rows"
        trackKey="id"
        [page]="2"
        [totalPages]="5"
        [total]="98"
        (pageChange)="lastPage = $event"
      >
        <ng-template mbCell="amount" let-row>NT$ {{ row['amount'] }}</ng-template>
      </mb-table>
    `,
  })
  class Host {
    columns: MbColumn[] = [
      { key: 'merchant', header: '商家' },
      { key: 'amount', header: '金額', align: 'right' },
    ];
    rows = [
      { id: 't1', merchant: '全聯福利中心', amount: -520 },
      { id: 't2', merchant: '薪資轉帳', amount: 62000 },
    ];
    lastPage = 0;
  }

  it('renders rows, custom cell templates, and pagination', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('NT$ -520');
    expect(el.textContent).toContain('第 2 / 5 頁');

    const [prev, next] = Array.from(el.querySelectorAll<HTMLButtonElement>('.mb-table-pager button'));
    next.click();
    expect(fixture.componentInstance.lastPage).toBe(3);
    prev.click();
    expect(fixture.componentInstance.lastPage).toBe(1);
  });
});

describe('MbDrawer / MbConfirmDialog', () => {
  @Component({
    imports: [MbDrawer, MbConfirmDialog],
    template: `
      <mb-drawer [(open)]="drawerOpen" title="交易詳情">內容</mb-drawer>
      <mb-confirm-dialog
        [(open)]="dialogOpen"
        title="鎖定帳戶"
        message="確定要鎖定嗎？"
        tone="danger"
        [requireReason]="true"
        (confirmed)="reason = $event"
      />
    `,
  })
  class Host {
    drawerOpen = signal(false);
    dialogOpen = signal(true);
    reason: string | null = 'unset';
  }

  it('opens/closes the drawer via two-way binding', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.mb-drawer-panel')).toBeNull();

    fixture.componentInstance.drawerOpen.set(true);
    await fixture.whenStable();
    expect(el.querySelector('.mb-drawer-panel')).toBeTruthy();

    (el.querySelector('.mb-drawer-close') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.drawerOpen()).toBe(false);
    expect(el.querySelector('.mb-drawer-panel')).toBeNull();
  });

  it('requires a reason before confirming and emits it', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const confirmBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.mb-dialog button')).at(-1)!;
    expect(confirmBtn.disabled).toBe(true);

    const textarea = el.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = '可疑交易調查';
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(confirmBtn.disabled).toBe(false);

    confirmBtn.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.reason).toBe('可疑交易調查');
    expect(fixture.componentInstance.dialogOpen()).toBe(false);
  });
});
