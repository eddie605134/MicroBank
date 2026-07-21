import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export interface MbColumn {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
}

/** Custom cell template: `<ng-template mbCell="balance" let-row>…</ng-template>` */
@Directive({ selector: 'ng-template[mbCell]' })
export class MbCellDef {
  readonly mbCell = input.required<string>();
  readonly template = inject(TemplateRef);
}

@Component({
  selector: 'mb-table',
  imports: [NgTemplateOutlet],
  template: `
    <div class="mb-table-scroll">
      <table>
        <thead>
          <tr>
            @for (col of columns(); track col.key) {
              <th [style.text-align]="col.align ?? 'left'">{{ col.header }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @if (loading()) {
            <tr>
              <td class="mb-table-state" [attr.colspan]="columns().length">載入中…</td>
            </tr>
          } @else {
            @for (row of rows(); track trackKey() ? row[trackKey()!] : $index) {
              <tr [class.mb-table-clickable]="clickableRows()" (click)="clickableRows() && rowClick.emit(row)">
                @for (col of columns(); track col.key) {
                  <td [style.text-align]="col.align ?? 'left'">
                    @if (cellTemplate(col.key); as tpl) {
                      <ng-container *ngTemplateOutlet="tpl; context: { $implicit: row }" />
                    } @else {
                      {{ row[col.key] }}
                    }
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td class="mb-table-state" [attr.colspan]="columns().length">{{ emptyMessage() }}</td>
              </tr>
            }
          }
        </tbody>
      </table>
    </div>
    @if (totalPages() > 1) {
      <footer class="mb-table-pager">
        <span>共 {{ total() }} 筆 · 第 {{ page() }} / {{ totalPages() }} 頁</span>
        <div class="mb-table-pager-buttons">
          <button type="button" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">上一頁</button>
          <button type="button" [disabled]="page() >= totalPages()" (click)="pageChange.emit(page() + 1)">下一頁</button>
        </div>
      </footer>
    }
  `,
  styles: `
    :host { display: block; }
    .mb-table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    th {
      padding: 0.625rem 0.75rem;
      font-weight: 600;
      color: var(--color-mb-muted, #64748b);
      border-bottom: 1px solid var(--color-mb-border, #e2e8f0);
      white-space: nowrap;
    }
    td {
      padding: 0.625rem 0.75rem;
      color: var(--color-mb-ink, #1e293b);
      border-bottom: 1px solid var(--color-mb-border, #e2e8f0);
    }
    tbody tr:hover { background: var(--color-mb-bg, #f8fafc); }
    tbody tr.mb-table-clickable { cursor: pointer; }
    .mb-table-state { text-align: center; color: var(--color-mb-muted, #64748b); padding: 2rem 0.75rem; }
    .mb-table-pager {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 0.75rem;
      font-size: 0.8125rem;
      color: var(--color-mb-muted, #64748b);
    }
    .mb-table-pager-buttons { display: flex; gap: 0.5rem; }
    .mb-table-pager button {
      font: inherit;
      padding: 0.25rem 0.75rem;
      background: var(--color-mb-surface, #fff);
      border: 1px solid var(--color-mb-border, #e2e8f0);
      border-radius: var(--radius-mb, 0.5rem);
      cursor: pointer;
    }
    .mb-table-pager button[disabled] { opacity: 0.5; cursor: not-allowed; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MbTable {
  readonly columns = input.required<MbColumn[]>();
  // rows are intentionally loose records — column templates own the typing
  readonly rows = input.required<Record<string, unknown>[]>();
  readonly trackKey = input<string>();
  readonly loading = input(false);
  readonly emptyMessage = input('沒有資料');

  readonly page = input(1);
  readonly totalPages = input(1);
  readonly total = input(0);
  readonly pageChange = output<number>();

  readonly clickableRows = input(false);
  readonly rowClick = output<Record<string, unknown>>();

  private readonly cellDefs = contentChildren(MbCellDef);
  private readonly cellMap = computed(() => {
    const map = new Map<string, TemplateRef<unknown>>();
    for (const def of this.cellDefs()) map.set(def.mbCell(), def.template);
    return map;
  });

  protected cellTemplate(key: string): TemplateRef<unknown> | undefined {
    return this.cellMap().get(key);
  }
}
