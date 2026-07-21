import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { Account, Transaction, TransactionPage } from '@microbank/shared/contracts';
import { TRANSACTION_CATEGORIES } from '@microbank/shared/contracts';
import {
  MbBadge,
  MbCard,
  MbCellDef,
  MbDrawer,
  MbErrorCard,
  MbField,
  MbTable,
  type MbColumn,
} from '@microbank/ui';
import { categoryLabel, formatMoney, getTransactions } from '../accounts-api';

@Component({
  selector: 'app-transactions-panel',
  imports: [FormsModule, MbCard, MbTable, MbCellDef, MbBadge, MbDrawer, MbErrorCard, MbField],
  template: `
    <mb-card title="交易明細">
      <div class="filters">
        <mb-field label="起始日">
          <input type="date" [ngModel]="from()" (ngModelChange)="setFilter(from, $event)" />
        </mb-field>
        <mb-field label="結束日">
          <input type="date" [ngModel]="to()" (ngModelChange)="setFilter(to, $event)" />
        </mb-field>
        <mb-field label="類別">
          <select [ngModel]="category()" (ngModelChange)="setFilter(category, $event)">
            <option value="">全部</option>
            @for (c of categories; track c) {
              <option [value]="c">{{ label(c) }}</option>
            }
          </select>
        </mb-field>
        <mb-field label="關鍵字">
          <input
            type="search"
            placeholder="搜尋商家或備註"
            [ngModel]="q()"
            (ngModelChange)="setFilter(q, $event)"
          />
        </mb-field>
      </div>

      @if (error()) {
        <mb-error-card message="交易明細載入失敗" (retry)="reload()" />
      } @else {
        <mb-table
          [columns]="columns"
          [rows]="$any(page()?.items ?? [])"
          trackKey="id"
          [loading]="loading()"
          [page]="pageNumber()"
          [totalPages]="page()?.totalPages ?? 1"
          [total]="page()?.total ?? 0"
          (pageChange)="pageNumber.set($event)"
          [clickableRows]="true"
          (rowClick)="selected.set($any($event))"
          emptyMessage="這個區間沒有交易"
        >
          <ng-template mbCell="date" let-row>{{ row.date.slice(0, 10) }}</ng-template>
          <ng-template mbCell="category" let-row>
            <mb-badge [tone]="row.amount > 0 ? 'success' : 'neutral'">{{ label(row.category) }}</mb-badge>
          </ng-template>
          <ng-template mbCell="amount" let-row>
            <span [class.credit]="row.amount > 0">{{ money(row.amount) }}</span>
          </ng-template>
          <ng-template mbCell="balanceAfter" let-row>{{ money(row.balanceAfter) }}</ng-template>
        </mb-table>
      }
    </mb-card>

    <mb-drawer [open]="selected() !== null" (openChange)="!$event && selected.set(null)" title="交易詳情">
      @if (selected(); as txn) {
        <dl class="detail">
          <dt>商家</dt>
          <dd>{{ txn.merchant }}</dd>
          <dt>時間</dt>
          <dd>{{ txn.date.replace('T', ' ').slice(0, 16) }}</dd>
          <dt>類別</dt>
          <dd>{{ label(txn.category) }}</dd>
          <dt>金額</dt>
          <dd [class.credit]="txn.amount > 0">{{ money(txn.amount) }}</dd>
          <dt>交易後餘額</dt>
          <dd>{{ money(txn.balanceAfter) }}</dd>
          @if (txn.memo) {
            <dt>備註</dt>
            <dd>{{ txn.memo }}</dd>
          }
          <dt>交易編號</dt>
          <dd class="mono">{{ txn.id }}</dd>
        </dl>
      }
    </mb-drawer>
  `,
  styles: `
    .filters {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .credit { color: var(--color-mb-success); font-weight: 600; }
    .detail { display: grid; grid-template-columns: auto 1fr; gap: 0.5rem 1.25rem; margin: 0; }
    .detail dt { color: var(--color-mb-muted); font-size: 0.875rem; }
    .detail dd { margin: 0; font-size: 0.9375rem; }
    .mono { font-family: ui-monospace, monospace; font-size: 0.8125rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsPanel {
  readonly account = input.required<Account>();
  /** bump to force a reload (e.g. after a cross-remote transfer event) */
  readonly refreshToken = input(0);

  protected readonly categories = TRANSACTION_CATEGORIES;
  protected readonly columns: MbColumn[] = [
    { key: 'date', header: '日期' },
    { key: 'merchant', header: '商家' },
    { key: 'category', header: '類別' },
    { key: 'amount', header: '金額', align: 'right' },
    { key: 'balanceAfter', header: '餘額', align: 'right' },
  ];

  protected readonly pageNumber = signal(1);
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly category = signal('');
  protected readonly q = signal('');

  protected readonly page = signal<TransactionPage | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal(false);
  protected readonly selected = signal<Transaction | null>(null);

  private readonly querySnapshot = computed(() => ({
    accountId: this.account().id,
    refresh: this.refreshToken(),
    page: this.pageNumber(),
    from: this.from() || undefined,
    to: this.to() || undefined,
    category: (this.category() || undefined) as TransactionPage['items'][number]['category'] | undefined,
    q: this.q() || undefined,
  }));

  constructor() {
    let lastAccount: string | null = null;
    effect(() => {
      const snapshot = this.querySnapshot();
      if (snapshot.accountId !== lastAccount) {
        lastAccount = snapshot.accountId;
        // switching accounts resets pagination without an extra fetch cycle
        if (snapshot.page !== 1) {
          this.pageNumber.set(1);
          return;
        }
      }
      void this.load(snapshot);
    });
  }

  protected setFilter(target: { set(value: string): void }, value: string): void {
    target.set(value);
    this.pageNumber.set(1);
  }

  protected reload(): void {
    void this.load(this.querySnapshot());
  }

  private async load(snapshot: ReturnType<typeof this.querySnapshot>): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const result = await getTransactions(snapshot.accountId, {
        page: snapshot.page,
        pageSize: 10,
        from: snapshot.from,
        to: snapshot.to,
        category: snapshot.category,
        q: snapshot.q,
      });
      this.page.set(result);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected label = categoryLabel;

  protected money(amount: number): string {
    return formatMoney(amount, this.account().currency);
  }
}
