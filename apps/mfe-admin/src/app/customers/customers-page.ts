import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { Customer, CustomerDetail, CustomerPage } from '@microbank/shared/contracts';
import {
  MbBadge,
  MbButton,
  MbCard,
  MbCellDef,
  MbConfirmDialog,
  MbDrawer,
  MbErrorCard,
  MbSpinner,
  MbTable,
  type MbColumn,
} from '@microbank/ui';
import {
  formatDateTime,
  getCustomerDetail,
  getCustomers,
  lockCustomer,
  resetOtp,
} from '../admin-api';

type PendingAction = { kind: 'lock' | 'unlock' | 'reset-otp'; customer: Customer } | null;

@Component({
  selector: 'app-customers-page',
  imports: [
    FormsModule,
    RouterLink,
    MbBadge,
    MbButton,
    MbCard,
    MbTable,
    MbCellDef,
    MbConfirmDialog,
    MbDrawer,
    MbErrorCard,
    MbSpinner,
  ],
  template: `
    <section class="page">
      <div class="page-head">
        <h2 class="page-title">行員後台 · 客戶管理</h2>
        <a routerLink="audit" class="page-link">稽核紀錄 →</a>
      </div>

      @if (error()) {
        <mb-error-card message="客戶資料載入失敗" (retry)="reload()" />
      } @else {
        <mb-card title="客戶列表">
          <div class="search-row">
            <input
              type="search"
              class="search"
              placeholder="搜尋姓名、Email 或客戶編號"
              [ngModel]="q()"
              (ngModelChange)="search($event)"
            />
          </div>
          <mb-table
            [columns]="columns"
            [rows]="$any(page()?.items ?? [])"
            trackKey="id"
            [loading]="loading()"
            [page]="pageNumber()"
            [totalPages]="page()?.totalPages ?? 1"
            [total]="page()?.total ?? 0"
            (pageChange)="pageNumber.set($event); reload()"
            [clickableRows]="true"
            (rowClick)="openDetail($any($event))"
            emptyMessage="找不到符合的客戶"
          >
            <ng-template mbCell="status" let-row>
              <mb-badge [tone]="row.status === 'locked' ? 'danger' : 'success'">
                {{ row.status === 'locked' ? '已鎖定' : '正常' }}
              </mb-badge>
            </ng-template>
            <ng-template mbCell="createdAt" let-row>{{ row.createdAt.slice(0, 10) }}</ng-template>
          </mb-table>
        </mb-card>
      }
    </section>

    <mb-drawer [open]="detailOpen()" (openChange)="detailOpen.set($event)" title="客戶詳情">
      @if (detailLoading()) {
        <div class="center"><mb-spinner /></div>
      } @else if (detail(); as d) {
        <div class="detail">
          <header class="detail-head">
            <div>
              <h4>{{ d.customer.name }} <span class="mono">{{ d.customer.id }}</span></h4>
              <p class="muted">{{ d.customer.email }} · {{ d.customer.phone }}</p>
            </div>
            <mb-badge [tone]="d.customer.status === 'locked' ? 'danger' : 'success'">
              {{ d.customer.status === 'locked' ? '已鎖定' : '正常' }}
            </mb-badge>
          </header>

          <div class="detail-actions">
            @if (d.customer.status === 'locked') {
              <button mb-button size="sm" type="button" (click)="ask('unlock', d.customer)">解除鎖定</button>
            } @else {
              <button mb-button variant="danger" size="sm" type="button" (click)="ask('lock', d.customer)">
                鎖定帳戶
              </button>
            }
            <button mb-button variant="secondary" size="sm" type="button" (click)="ask('reset-otp', d.customer)">
              重置 OTP
            </button>
          </div>

          @if (actionMessage(); as msg) {
            <p class="action-message">{{ msg }}</p>
          }

          <h5>帳戶狀態</h5>
          <ul class="mini-list">
            @for (account of d.accounts; track account.id) {
              <li>
                <span>{{ account.name }} <span class="mono">{{ account.number }}</span></span>
                <mb-badge [tone]="account.status === 'locked' ? 'danger' : 'success'">
                  {{ account.status === 'locked' ? '鎖定' : '正常' }}
                </mb-badge>
              </li>
            }
          </ul>

          <h5>最近登入紀錄</h5>
          <ul class="mini-list">
            @for (login of d.recentLogins.slice(0, 6); track $index) {
              <li>
                <span>{{ fmt(login.at) }} · {{ login.device }}</span>
                <mb-badge [tone]="login.success ? 'success' : 'danger'">
                  {{ login.success ? '成功' : '失敗' }}
                </mb-badge>
              </li>
            }
          </ul>
        </div>
      }
    </mb-drawer>

    <mb-confirm-dialog
      [open]="pending() !== null"
      (openChange)="!$event && pending.set(null)"
      [title]="pendingTitle()"
      [message]="pendingMessage()"
      [confirmLabel]="pending()?.kind === 'lock' ? '鎖定' : '確認'"
      [tone]="pending()?.kind === 'lock' ? 'danger' : 'primary'"
      [requireReason]="true"
      (confirmed)="execute($event)"
      (cancelled)="pending.set(null)"
    />
  `,
  styles: `
    .page { padding: 1.5rem; display: grid; gap: 1.5rem; }
    .page-head { display: flex; align-items: baseline; justify-content: space-between; }
    .page-title { margin: 0; font-size: 1.25rem; color: var(--color-mb-ink); }
    .page-link { font-size: 0.875rem; color: var(--color-mb-primary); text-decoration: none; }
    .search-row { margin-bottom: 1rem; }
    .search {
      width: min(24rem, 100%);
      font: inherit;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--color-mb-border);
      border-radius: var(--radius-mb);
    }
    .center { display: grid; place-items: center; padding: 2rem; }
    .detail { display: grid; gap: 1rem; }
    .detail-head { display: flex; justify-content: space-between; align-items: start; gap: 1rem; }
    .detail-head h4 { margin: 0; font-size: 1rem; }
    .muted { margin: 0.25rem 0 0; color: var(--color-mb-muted); font-size: 0.8125rem; }
    .mono { font-family: ui-monospace, monospace; font-size: 0.75rem; color: var(--color-mb-muted); }
    .detail-actions { display: flex; gap: 0.5rem; }
    .action-message { margin: 0; font-size: 0.8125rem; color: var(--color-mb-success); }
    h5 { margin: 0.5rem 0 0; font-size: 0.875rem; color: var(--color-mb-muted); }
    .mini-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
    .mini-list li {
      display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
      font-size: 0.8125rem; padding: 0.5rem 0.75rem;
      background: var(--color-mb-bg); border-radius: var(--radius-mb);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersPage {
  protected readonly columns: MbColumn[] = [
    { key: 'id', header: '客戶編號' },
    { key: 'name', header: '姓名' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: '狀態' },
    { key: 'createdAt', header: '開戶日' },
  ];

  protected readonly q = signal('');
  protected readonly pageNumber = signal(1);
  protected readonly page = signal<CustomerPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  protected readonly detailOpen = signal(false);
  protected readonly detail = signal<CustomerDetail | null>(null);
  protected readonly detailLoading = signal(false);

  protected readonly pending = signal<PendingAction>(null);
  protected readonly actionMessage = signal<string | null>(null);

  constructor() {
    void this.reload();
  }

  protected search(value: string): void {
    this.q.set(value);
    this.pageNumber.set(1);
    void this.reload();
  }

  protected async reload(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      this.page.set(await getCustomers({ page: this.pageNumber(), q: this.q() || undefined }));
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected async openDetail(customer: Customer): Promise<void> {
    this.detailOpen.set(true);
    this.detailLoading.set(true);
    this.actionMessage.set(null);
    try {
      this.detail.set(await getCustomerDetail(customer.id));
    } catch {
      this.detailOpen.set(false);
    } finally {
      this.detailLoading.set(false);
    }
  }

  protected ask(kind: 'lock' | 'unlock' | 'reset-otp', customer: Customer): void {
    this.pending.set({ kind, customer });
  }

  protected pendingTitle(): string {
    switch (this.pending()?.kind) {
      case 'lock':
        return '鎖定客戶帳戶';
      case 'unlock':
        return '解除客戶鎖定';
      case 'reset-otp':
        return '重置模擬 OTP';
      default:
        return '';
    }
  }

  protected pendingMessage(): string {
    const pending = this.pending();
    if (!pending) return '';
    const name = pending.customer.name;
    switch (pending.kind) {
      case 'lock':
        return `將鎖定「${name}」的所有帳戶，該客戶將無法登入與交易。`;
      case 'unlock':
        return `將解除「${name}」的帳戶鎖定，恢復正常使用。`;
      case 'reset-otp':
        return `將為「${name}」重置模擬 OTP 裝置綁定。`;
    }
  }

  protected async execute(reason: string | null): Promise<void> {
    const pending = this.pending();
    this.pending.set(null);
    if (!pending || !reason) return;
    try {
      if (pending.kind === 'reset-otp') {
        await resetOtp(pending.customer.id, reason);
        this.actionMessage.set('OTP 已重置，操作已寫入稽核紀錄');
      } else {
        await lockCustomer(pending.customer.id, pending.kind === 'lock', reason);
        this.actionMessage.set(
          pending.kind === 'lock' ? '帳戶已鎖定，操作已寫入稽核紀錄' : '已解除鎖定，操作已寫入稽核紀錄',
        );
      }
      await Promise.all([this.reload(), this.openDetailSilently(pending.customer.id)]);
    } catch {
      this.actionMessage.set('操作失敗，請稍後再試');
    }
  }

  private async openDetailSilently(id: string): Promise<void> {
    try {
      this.detail.set(await getCustomerDetail(id));
    } catch {
      /* keep the stale detail view */
    }
  }

  protected fmt = formatDateTime;
}
