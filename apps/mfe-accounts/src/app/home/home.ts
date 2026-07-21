import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import type { Account } from '@microbank/shared/contracts';
import { selectEvent } from '@microbank/shared/events';
import { MbBadge, MbErrorCard, MbSpinner } from '@microbank/ui';
import { formatMoney, getAccounts } from '../accounts-api';
import { TransactionsPanel } from '../transactions/transactions-panel';

const TYPE_LABELS: Record<Account['type'], string> = {
  checking: '活期存款',
  foreign_currency: '外幣',
  credit_card: '信用卡',
};

@Component({
  selector: 'app-accounts-home',
  imports: [MbBadge, MbErrorCard, MbSpinner, TransactionsPanel],
  template: `
    <section class="page">
      <h2 class="page-title">帳戶總覽</h2>

      @if (error()) {
        <mb-error-card message="帳戶資料載入失敗" (retry)="load()" />
      } @else if (loading()) {
        <div class="center"><mb-spinner [size]="32" /></div>
      } @else {
        <div class="cards">
          @for (account of accounts(); track account.id) {
            <button
              type="button"
              class="account-card"
              [class.selected]="account.id === selected()?.id"
              (click)="selected.set(account)"
            >
              <div class="card-top">
                <span class="account-name">{{ account.name }}</span>
                <mb-badge [tone]="badgeTone(account)">{{ typeLabel(account) }}</mb-badge>
              </div>
              <p class="account-number">{{ account.number }}</p>
              <p class="balance" [class.negative]="account.balance < 0">
                {{ money(account) }}
              </p>
              @if (account.status === 'locked') {
                <mb-badge tone="danger">已鎖定</mb-badge>
              }
            </button>
          }
        </div>

        @if (selected(); as account) {
          <app-transactions-panel [account]="account" [refreshToken]="refreshCounter()" />
        }
      }
    </section>
  `,
  styles: `
    .page { padding: 1.5rem; display: grid; gap: 1.5rem; }
    .page-title { margin: 0; font-size: 1.25rem; color: var(--color-mb-ink); }
    .center { display: grid; place-items: center; padding: 3rem; }
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
      gap: 1rem;
    }
    .account-card {
      font: inherit;
      text-align: left;
      display: grid;
      gap: 0.375rem;
      padding: 1.25rem;
      background: var(--color-mb-surface);
      border: 1px solid var(--color-mb-border);
      border-radius: var(--radius-mb-lg);
      cursor: pointer;
      transition: border-color 120ms ease, box-shadow 120ms ease;
    }
    .account-card:hover { border-color: var(--color-mb-primary); }
    .account-card.selected {
      border-color: var(--color-mb-primary);
      box-shadow: 0 0 0 2px var(--color-mb-primary-soft);
    }
    .card-top { display: flex; align-items: center; justify-content: space-between; }
    .account-name { font-weight: 600; color: var(--color-mb-ink); }
    .account-number { margin: 0; font-size: 0.8125rem; color: var(--color-mb-muted); }
    .balance { margin: 0.25rem 0 0; font-size: 1.375rem; font-weight: 700; color: var(--color-mb-ink); }
    .balance.negative { color: var(--color-mb-danger); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly accounts = signal<Account[]>([]);
  protected readonly selected = signal<Account | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  /** bumped when mfe-transfers broadcasts a completed transfer */
  protected readonly refreshCounter = signal(0);

  constructor() {
    void this.load();

    // cross-remote reaction: a completed transfer invalidates balances here
    let lastSeq = 0;
    effect(() => {
      const event = selectEvent('transfer:completed');
      if (event && event.seq !== lastSeq) {
        lastSeq = event.seq;
        this.refreshCounter.update((n) => n + 1);
        void this.load({ keepSelection: true });
      }
    });
  }

  protected async load(opts: { keepSelection?: boolean } = {}): Promise<void> {
    this.loading.set(this.accounts().length === 0);
    this.error.set(false);
    try {
      const { accounts } = await getAccounts();
      this.accounts.set(accounts);
      const keep = opts.keepSelection ? accounts.find((a) => a.id === this.selected()?.id) : null;
      this.selected.set(keep ?? accounts[0] ?? null);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected typeLabel(account: Account): string {
    return TYPE_LABELS[account.type];
  }

  protected badgeTone(account: Account): 'info' | 'warning' | 'neutral' {
    switch (account.type) {
      case 'checking':
        return 'info';
      case 'foreign_currency':
        return 'warning';
      default:
        return 'neutral';
    }
  }

  protected money(account: Account): string {
    return formatMoney(account.balance, account.currency);
  }
}
