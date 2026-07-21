import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { Account, Payee, Transfer } from '@microbank/shared/contracts';
import { emitEvent } from '@microbank/shared/events';
import { ApiClientError } from '@microbank/shared/api';
import { MbButton, MbCard, MbErrorCard, MbField, MbSpinner } from '@microbank/ui';
import {
  confirmTransfer,
  formatTwd,
  getAccounts,
  getPayees,
  initiateTransfer,
} from '../transfers-api';

type Step = 1 | 2 | 3 | 4 | 5;
const STEP_TITLES = ['選擇來源帳戶', '轉帳對象與金額', '確認轉帳內容', '簡訊 OTP 驗證', '轉帳結果'];

@Component({
  selector: 'app-transfer-wizard',
  imports: [ReactiveFormsModule, RouterLink, MbButton, MbCard, MbErrorCard, MbField, MbSpinner],
  template: `
    <section class="page">
      <div class="page-head">
        <h2 class="page-title">轉帳中心</h2>
        <a routerLink="payees" class="page-link">管理約定帳號 →</a>
      </div>

      <ol class="steps" aria-label="轉帳步驟">
        @for (title of stepTitles; track $index; let i = $index) {
          <li [class.active]="step() === i + 1" [class.done]="step() > i + 1">
            <span class="step-no">{{ i + 1 }}</span>{{ title }}
          </li>
        }
      </ol>

      @if (loadError()) {
        <mb-error-card message="資料載入失敗" (retry)="load()" />
      } @else if (loading()) {
        <div class="center"><mb-spinner [size]="32" /></div>
      } @else {
        <mb-card [title]="stepTitles[step() - 1]">
          @switch (step()) {
            @case (1) {
              <div class="source-list">
                @for (account of transferable(); track account.id) {
                  <label class="source-option" [class.selected]="sourceId() === account.id">
                    <input
                      type="radio"
                      name="source"
                      [value]="account.id"
                      [checked]="sourceId() === account.id"
                      (change)="sourceId.set(account.id)"
                    />
                    <span class="source-name">{{ account.name }}</span>
                    <span class="source-number">{{ account.number }}</span>
                    <span class="source-balance">{{ twd(account.balance) }}</span>
                  </label>
                }
              </div>
              <footer class="actions">
                <span></span>
                <button mb-button type="button" [disabled]="!sourceId()" (click)="step.set(2)">下一步</button>
              </footer>
            }
            @case (2) {
              <form [formGroup]="detailForm" class="detail-form" (ngSubmit)="goConfirm()">
                <mb-field label="轉帳對象" [required]="true" [error]="payeeError()">
                  <select formControlName="payeeId">
                    <option value="" disabled>請選擇約定帳號</option>
                    @for (payee of payees(); track payee.id) {
                      <option [value]="payee.id">
                        {{ payee.nickname || payee.name }}（{{ payee.bankCode }} · {{ payee.accountNumber }}）
                      </option>
                    }
                  </select>
                </mb-field>
                <mb-field
                  label="金額（TWD）"
                  [required]="true"
                  [error]="amountError()"
                  [hint]="'可用餘額 ' + twd(sourceAccount()?.balance ?? 0)"
                >
                  <input formControlName="amount" type="number" min="1" placeholder="0" />
                </mb-field>
                <mb-field label="備註" [error]="null">
                  <input formControlName="memo" maxlength="100" placeholder="選填" />
                </mb-field>
                <footer class="actions">
                  <button mb-button variant="secondary" type="button" (click)="step.set(1)">上一步</button>
                  <button mb-button type="submit">下一步</button>
                </footer>
              </form>
            }
            @case (3) {
              <dl class="summary">
                <dt>來源帳戶</dt>
                <dd>{{ sourceAccount()?.name }}（{{ sourceAccount()?.number }}）</dd>
                <dt>轉入對象</dt>
                <dd>{{ selectedPayeeLabel() }}</dd>
                <dt>金額</dt>
                <dd class="amount">{{ twd(detailForm.controls.amount.value ?? 0) }}</dd>
                @if (detailForm.controls.memo.value) {
                  <dt>備註</dt>
                  <dd>{{ detailForm.controls.memo.value }}</dd>
                }
              </dl>
              @if (submitError(); as err) {
                <p class="error" role="alert">{{ err }}</p>
              }
              <footer class="actions">
                <button mb-button variant="secondary" type="button" (click)="step.set(2)">上一步</button>
                <button mb-button [loading]="submitting()" type="button" (click)="submitInitiate()">
                  確認，發送 OTP
                </button>
              </footer>
            }
            @case (4) {
              <p class="otp-hint">
                模擬簡訊已送出。示範環境的 OTP 為：<code>{{ otpHint() }}</code>
              </p>
              <form [formGroup]="otpForm" (ngSubmit)="submitConfirm()">
                <mb-field label="OTP 驗證碼" [required]="true" [error]="otpError()">
                  <input formControlName="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
                </mb-field>
                @if (submitError(); as err) {
                  <p class="error" role="alert">{{ err }}</p>
                }
                <footer class="actions">
                  <button mb-button variant="secondary" type="button" (click)="step.set(3)">上一步</button>
                  <button mb-button [loading]="submitting()" type="submit">確認轉帳</button>
                </footer>
              </form>
            }
            @case (5) {
              <div class="result">
                <p class="result-icon">✅</p>
                <h3>轉帳成功</h3>
                <p>
                  已從 {{ sourceAccount()?.name }} 轉出
                  <strong>{{ twd(completed()?.amount ?? 0) }}</strong> 給
                  {{ completed()?.recipientName }}。
                </p>
                <p class="muted">新餘額：{{ twd(newBalance() ?? 0) }} · 帳戶總覽已同步更新</p>
                <footer class="actions center-actions">
                  <button mb-button variant="secondary" type="button" (click)="reset()">再轉一筆</button>
                  <a mb-button href="/accounts">查看帳戶總覽</a>
                </footer>
              </div>
            }
          }
        </mb-card>
      }
    </section>
  `,
  styles: `
    .page { padding: 1.5rem; display: grid; gap: 1.5rem; max-width: 44rem; }
    .page-head { display: flex; align-items: baseline; justify-content: space-between; }
    .page-title { margin: 0; font-size: 1.25rem; color: var(--color-mb-ink); }
    .page-link { font-size: 0.875rem; color: var(--color-mb-primary); text-decoration: none; }
    .center { display: grid; place-items: center; padding: 3rem; }
    .steps { display: flex; gap: 0.25rem; list-style: none; margin: 0; padding: 0; flex-wrap: wrap; }
    .steps li {
      display: flex; align-items: center; gap: 0.375rem;
      font-size: 0.8125rem; color: var(--color-mb-muted);
      padding: 0.25rem 0.625rem; border-radius: 9999px;
    }
    .steps li.active { background: var(--color-mb-primary-soft); color: var(--color-mb-primary); font-weight: 600; }
    .steps li.done { color: var(--color-mb-success); }
    .step-no {
      display: inline-grid; place-items: center;
      width: 1.25rem; height: 1.25rem; border-radius: 9999px;
      background: var(--color-mb-border); font-size: 0.6875rem;
    }
    .steps li.active .step-no { background: var(--color-mb-primary); color: #fff; }
    .steps li.done .step-no { background: var(--color-mb-success); color: #fff; }
    .source-list { display: grid; gap: 0.75rem; }
    .source-option {
      display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0.375rem 0.75rem;
      padding: 0.875rem 1rem; border: 1px solid var(--color-mb-border);
      border-radius: var(--radius-mb); cursor: pointer;
    }
    .source-option.selected { border-color: var(--color-mb-primary); background: var(--color-mb-primary-soft); }
    .source-option input { grid-row: span 2; }
    .source-name { font-weight: 600; }
    .source-number { grid-column: 2; font-size: 0.8125rem; color: var(--color-mb-muted); }
    .source-balance { grid-row: span 2; font-weight: 600; }
    .detail-form { display: grid; gap: 1rem; }
    .actions { display: flex; justify-content: space-between; margin-top: 1.5rem; }
    .center-actions { justify-content: center; gap: 0.75rem; }
    .summary { display: grid; grid-template-columns: auto 1fr; gap: 0.625rem 1.5rem; margin: 0; }
    .summary dt { color: var(--color-mb-muted); font-size: 0.875rem; }
    .summary dd { margin: 0; }
    .summary .amount { font-size: 1.25rem; font-weight: 700; color: var(--color-mb-primary); }
    .otp-hint { margin: 0 0 1rem; font-size: 0.9rem; color: var(--color-mb-muted); }
    .otp-hint code {
      background: var(--color-mb-primary-soft); color: var(--color-mb-primary);
      padding: 0.125rem 0.5rem; border-radius: 0.25rem; font-weight: 700; letter-spacing: 0.1em;
    }
    .error { margin: 0.75rem 0 0; color: var(--color-mb-danger); font-size: 0.875rem; }
    .result { text-align: center; display: grid; gap: 0.5rem; }
    .result-icon { font-size: 2.5rem; margin: 0; }
    .result h3 { margin: 0; }
    .muted { color: var(--color-mb-muted); font-size: 0.875rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransferWizard {
  protected readonly stepTitles = STEP_TITLES;
  protected readonly step = signal<Step>(1);

  protected readonly accounts = signal<Account[]>([]);
  protected readonly payees = signal<Payee[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  protected readonly sourceId = signal<string | null>(null);
  protected readonly transferable = computed(() =>
    // credit cards cannot be a transfer source; foreign accounts are TWD-only demo-excluded
    this.accounts().filter((a) => a.type === 'checking' && a.status === 'active'),
  );
  protected readonly sourceAccount = computed(
    () => this.accounts().find((a) => a.id === this.sourceId()) ?? null,
  );

  protected readonly detailForm = new FormGroup({
    payeeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    memo: new FormControl('', { nonNullable: true }),
  });

  protected readonly otpForm = new FormGroup({
    otp: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
    }),
  });

  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly pendingTransfer = signal<Transfer | null>(null);
  protected readonly otpHint = signal('');
  protected readonly completed = signal<Transfer | null>(null);
  protected readonly newBalance = signal<number | null>(null);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const [{ accounts }, { payees }] = await Promise.all([getAccounts(), getPayees()]);
      this.accounts.set(accounts);
      this.payees.set(payees);
    } catch {
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected selectedPayeeLabel(): string {
    const payee = this.payees().find((p) => p.id === this.detailForm.controls.payeeId.value);
    return payee ? `${payee.name}（${payee.bankCode} · ${payee.accountNumber}）` : '';
  }

  protected payeeError(): string | null {
    const control = this.detailForm.controls.payeeId;
    return control.touched && control.hasError('required') ? '請選擇轉帳對象' : null;
  }

  protected amountError(): string | null {
    const control = this.detailForm.controls.amount;
    if (!control.touched || control.valid) return null;
    if (control.hasError('required')) return '請輸入金額';
    if (control.hasError('min')) return '金額必須大於 0';
    return null;
  }

  protected otpError(): string | null {
    const control = this.otpForm.controls.otp;
    if (!control.touched || control.valid) return null;
    return '請輸入 6 位數字驗證碼';
  }

  protected goConfirm(): void {
    this.detailForm.markAllAsTouched();
    if (this.detailForm.invalid) return;
    const balance = this.sourceAccount()?.balance ?? 0;
    if ((this.detailForm.controls.amount.value ?? 0) > balance) {
      this.detailForm.controls.amount.setErrors({ min: true });
      return;
    }
    this.submitError.set(null);
    this.step.set(3);
  }

  protected async submitInitiate(): Promise<void> {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.submitError.set(null);
    try {
      const { payeeId, amount, memo } = this.detailForm.getRawValue();
      const result = await initiateTransfer({
        fromAccountId: this.sourceId()!,
        payeeId,
        amount: amount ?? 0,
        memo: memo || undefined,
      });
      this.pendingTransfer.set(result.transfer);
      this.otpHint.set(result.otpHint);
      this.otpForm.reset();
      this.step.set(4);
    } catch (err) {
      this.submitError.set(err instanceof ApiClientError ? err.message : '連線失敗，請稍後再試');
    } finally {
      this.submitting.set(false);
    }
  }

  protected async submitConfirm(): Promise<void> {
    this.otpForm.markAllAsTouched();
    if (this.otpForm.invalid || this.submitting()) return;
    this.submitting.set(true);
    this.submitError.set(null);
    try {
      const result = await confirmTransfer(
        this.pendingTransfer()!.id,
        this.otpForm.controls.otp.value,
      );
      this.completed.set(result.transfer);
      this.newBalance.set(result.newBalance);
      this.step.set(5);

      // cross-remote broadcast: mfe-accounts listens and refreshes balances
      emitEvent('transfer:completed', {
        fromAccountId: result.transfer.fromAccountId,
        amount: result.transfer.amount,
        newBalance: result.newBalance,
        at: result.transfer.completedAt ?? result.transfer.createdAt,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'OTP_INVALID') {
        this.submitError.set('OTP 驗證碼錯誤，請重新輸入');
      } else {
        this.submitError.set(err instanceof ApiClientError ? err.message : '連線失敗，請稍後再試');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  protected reset(): void {
    this.step.set(1);
    this.detailForm.reset({ payeeId: '', memo: '' });
    this.otpForm.reset();
    this.pendingTransfer.set(null);
    this.completed.set(null);
    this.submitError.set(null);
    void this.load();
  }

  protected twd = formatTwd;
}
