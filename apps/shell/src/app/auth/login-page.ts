import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MbButton, MbCard, MbField } from '@microbank/ui';
import { ApiClientError, login } from '@microbank/shared/api';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, MbButton, MbCard, MbField],
  template: `
    <div class="login-wrap">
      <mb-card title="登入 MicroBank">
        <form [formGroup]="form" (ngSubmit)="submit()" class="login-form">
          <mb-field label="使用者名稱" [required]="true" [error]="fieldError('username')">
            <input formControlName="username" autocomplete="username" placeholder="amy / david / staff" />
          </mb-field>
          <mb-field label="密碼" [required]="true" [error]="fieldError('password')">
            <input formControlName="password" type="password" autocomplete="current-password" />
          </mb-field>
          <mb-field
            label="簡訊 OTP（模擬）"
            [required]="true"
            hint="示範環境固定為 000000"
            [error]="fieldError('otp')"
          >
            <input formControlName="otp" inputmode="numeric" maxlength="6" placeholder="000000" />
          </mb-field>

          @if (serverError(); as err) {
            <p class="login-error" role="alert">{{ err }}</p>
          }

          <button mb-button type="submit" [loading]="submitting()">登入</button>
        </form>

        <p class="login-hint">
          示範帳號：<code>amy / demo1234</code>（客戶）、<code>staff / staff1234</code>（行員）
        </p>
      </mb-card>
    </div>
  `,
  styles: `
    .login-wrap {
      min-height: calc(100vh - 8rem);
      display: grid;
      place-items: center;
      padding: 2rem 1rem;
    }
    mb-card { width: min(24rem, 100%); }
    .login-form { display: grid; gap: 1rem; }
    .login-error { margin: 0; color: var(--color-mb-danger); font-size: 0.875rem; }
    .login-hint { margin: 1.25rem 0 0; font-size: 0.8125rem; color: var(--color-mb-muted); }
    code { background: var(--color-mb-bg); padding: 0 0.25rem; border-radius: 0.25rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    otp: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{6}$/)],
    }),
  });

  protected fieldError(name: 'username' | 'password' | 'otp'): string | null {
    const control = this.form.controls[name];
    if (!control.touched || control.valid) return null;
    if (control.hasError('required')) return '必填';
    if (control.hasError('pattern')) return '請輸入 6 位數字';
    return null;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;
    this.submitting.set(true);
    this.serverError.set(null);
    const { username, password, otp } = this.form.getRawValue();
    try {
      await login(username, password, otp);
      await this.router.navigateByUrl('/accounts');
    } catch (err) {
      this.serverError.set(
        err instanceof ApiClientError ? messageFor(err) : '無法連線到伺服器，請稍後再試',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}

function messageFor(err: ApiClientError): string {
  switch (err.code) {
    case 'UNAUTHORIZED':
      return '帳號或密碼錯誤';
    case 'OTP_INVALID':
      return 'OTP 驗證碼錯誤';
    case 'ACCOUNT_LOCKED':
      return '此帳戶已被鎖定，請聯絡銀行';
    default:
      return err.message;
  }
}
