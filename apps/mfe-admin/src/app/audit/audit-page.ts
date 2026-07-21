import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { AuditLogPage } from '@microbank/shared/contracts';
import { MbBadge, MbCard, MbCellDef, MbErrorCard, MbTable, type MbColumn } from '@microbank/ui';
import { formatDateTime, getAuditLog } from '../admin-api';

const ACTION_LABELS: Record<string, { label: string; tone: 'danger' | 'success' | 'info' }> = {
  'customer.lock': { label: '鎖定帳戶', tone: 'danger' },
  'customer.unlock': { label: '解除鎖定', tone: 'success' },
  'customer.reset_otp': { label: '重置 OTP', tone: 'info' },
};

@Component({
  selector: 'app-audit-page',
  imports: [RouterLink, MbBadge, MbCard, MbTable, MbCellDef, MbErrorCard],
  template: `
    <section class="page">
      <div class="page-head">
        <h2 class="page-title">行員後台 · 稽核紀錄</h2>
        <a routerLink=".." class="page-link">← 回客戶管理</a>
      </div>

      @if (error()) {
        <mb-error-card message="稽核紀錄載入失敗" (retry)="reload()" />
      } @else {
        <mb-card title="操作稽核（新到舊）">
          <mb-table
            [columns]="columns"
            [rows]="$any(page()?.items ?? [])"
            trackKey="id"
            [loading]="loading()"
            [page]="pageNumber()"
            [totalPages]="page()?.totalPages ?? 1"
            [total]="page()?.total ?? 0"
            (pageChange)="pageNumber.set($event); reload()"
            emptyMessage="尚無稽核紀錄"
          >
            <ng-template mbCell="at" let-row>{{ fmt(row.at) }}</ng-template>
            <ng-template mbCell="action" let-row>
              <mb-badge [tone]="actionTone(row.action)">{{ actionLabel(row.action) }}</mb-badge>
            </ng-template>
          </mb-table>
        </mb-card>
      }
    </section>
  `,
  styles: `
    .page { padding: 1.5rem; display: grid; gap: 1.5rem; }
    .page-head { display: flex; align-items: baseline; justify-content: space-between; }
    .page-title { margin: 0; font-size: 1.25rem; color: var(--color-mb-ink); }
    .page-link { font-size: 0.875rem; color: var(--color-mb-primary); text-decoration: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditPage {
  protected readonly columns: MbColumn[] = [
    { key: 'at', header: '時間' },
    { key: 'actorName', header: '操作人' },
    { key: 'action', header: '操作' },
    { key: 'targetId', header: '客戶編號' },
    { key: 'reason', header: '原因' },
  ];

  protected readonly pageNumber = signal(1);
  protected readonly page = signal<AuditLogPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  constructor() {
    void this.reload();
  }

  protected async reload(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      this.page.set(await getAuditLog(this.pageNumber()));
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected actionLabel(action: string): string {
    return ACTION_LABELS[action]?.label ?? action;
  }

  protected actionTone(action: string): 'danger' | 'success' | 'info' | 'neutral' {
    return ACTION_LABELS[action]?.tone ?? 'neutral';
  }

  protected fmt = formatDateTime;
}
