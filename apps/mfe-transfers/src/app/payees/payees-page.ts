import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { Payee } from '@microbank/shared/contracts';
import { ApiClientError } from '@microbank/shared/api';
import {
  MbButton,
  MbCard,
  MbCellDef,
  MbConfirmDialog,
  MbErrorCard,
  MbField,
  MbTable,
  type MbColumn,
} from '@microbank/ui';
import { createPayee, deletePayee, getPayees, updatePayee } from '../transfers-api';

@Component({
  selector: 'app-payees-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MbButton,
    MbCard,
    MbTable,
    MbCellDef,
    MbConfirmDialog,
    MbErrorCard,
    MbField,
  ],
  template: `
    <section class="page">
      <div class="page-head">
        <h2 class="page-title">約定帳號管理</h2>
        <a routerLink=".." class="page-link">← 回轉帳</a>
      </div>

      @if (error()) {
        <mb-error-card message="約定帳號載入失敗" (retry)="load()" />
      } @else {
        <mb-card title="我的約定帳號">
          <mb-table [columns]="columns" [rows]="$any(payees())" trackKey="id" [loading]="loading()" emptyMessage="尚未新增約定帳號">
            <ng-template mbCell="account" let-row>{{ row.bankCode }} · {{ row.accountNumber }}</ng-template>
            <ng-template mbCell="actions" let-row>
              <div class="row-actions">
                <button mb-button variant="ghost" size="sm" type="button" (click)="startEdit($any(row))">編輯</button>
                <button mb-button variant="ghost" size="sm" type="button" class="danger" (click)="askDelete($any(row))">刪除</button>
              </div>
            </ng-template>
          </mb-table>
        </mb-card>

        <mb-card [title]="editing() ? '編輯約定帳號' : '新增約定帳號'">
          <form [formGroup]="form" (ngSubmit)="save()" class="form">
            <mb-field label="戶名" [required]="true" [error]="fieldError('name', '請輸入戶名')">
              <input formControlName="name" />
            </mb-field>
            <mb-field label="銀行代碼" [required]="true" [error]="fieldError('bankCode', '3 位數字')">
              <input formControlName="bankCode" maxlength="3" inputmode="numeric" placeholder="012" />
            </mb-field>
            <mb-field label="帳號" [required]="true" [error]="fieldError('accountNumber', '10-14 位數字')">
              <input formControlName="accountNumber" maxlength="14" inputmode="numeric" />
            </mb-field>
            <mb-field label="暱稱" [error]="null">
              <input formControlName="nickname" placeholder="選填" />
            </mb-field>
            @if (serverError(); as err) {
              <p class="error" role="alert">{{ err }}</p>
            }
            <footer class="actions">
              @if (editing()) {
                <button mb-button variant="secondary" type="button" (click)="cancelEdit()">取消編輯</button>
              } @else {
                <span></span>
              }
              <button mb-button type="submit" [loading]="saving()">{{ editing() ? '儲存變更' : '新增' }}</button>
            </footer>
          </form>
        </mb-card>
      }
    </section>

    <mb-confirm-dialog
      [open]="pendingDelete() !== null"
      (openChange)="!$event && pendingDelete.set(null)"
      title="刪除約定帳號"
      [message]="'確定要刪除「' + (pendingDelete()?.nickname || pendingDelete()?.name) + '」嗎？此操作無法復原。'"
      confirmLabel="刪除"
      tone="danger"
      (confirmed)="confirmDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
  styles: `
    .page { padding: 1.5rem; display: grid; gap: 1.5rem; max-width: 44rem; }
    .page-head { display: flex; align-items: baseline; justify-content: space-between; }
    .page-title { margin: 0; font-size: 1.25rem; color: var(--color-mb-ink); }
    .page-link { font-size: 0.875rem; color: var(--color-mb-primary); text-decoration: none; }
    .form { display: grid; gap: 1rem; }
    .actions { display: flex; justify-content: space-between; }
    .row-actions { display: flex; gap: 0.25rem; justify-content: flex-end; }
    .danger { color: var(--color-mb-danger); }
    .error { margin: 0; color: var(--color-mb-danger); font-size: 0.875rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayeesPage {
  protected readonly columns: MbColumn[] = [
    { key: 'name', header: '戶名' },
    { key: 'account', header: '帳號' },
    { key: 'nickname', header: '暱稱' },
    { key: 'actions', header: '', align: 'right' },
  ];

  protected readonly payees = signal<Payee[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly editing = signal<Payee | null>(null);
  protected readonly pendingDelete = signal<Payee | null>(null);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    bankCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{3}$/)],
    }),
    accountNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{10,14}$/)],
    }),
    nickname: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const { payees } = await getPayees();
      this.payees.set(payees);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected fieldError(name: 'name' | 'bankCode' | 'accountNumber', message: string): string | null {
    const control = this.form.controls[name];
    return control.touched && control.invalid ? message : null;
  }

  protected startEdit(payee: Payee): void {
    this.editing.set(payee);
    this.form.setValue({
      name: payee.name,
      bankCode: payee.bankCode,
      accountNumber: payee.accountNumber,
      nickname: payee.nickname ?? '',
    });
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
  }

  protected async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.serverError.set(null);
    const value = this.form.getRawValue();
    const input = { ...value, nickname: value.nickname || undefined };
    try {
      const current = this.editing();
      if (current) {
        await updatePayee(current.id, input);
      } else {
        await createPayee(input);
      }
      this.cancelEdit();
      await this.load();
    } catch (err) {
      this.serverError.set(err instanceof ApiClientError ? err.message : '儲存失敗，請稍後再試');
    } finally {
      this.saving.set(false);
    }
  }

  protected async confirmDelete(): Promise<void> {
    const payee = this.pendingDelete();
    this.pendingDelete.set(null);
    if (!payee) return;
    try {
      await deletePayee(payee.id);
      await this.load();
    } catch {
      this.error.set(true);
    }
  }

  protected askDelete(payee: Payee): void {
    this.pendingDelete.set(payee);
  }
}
