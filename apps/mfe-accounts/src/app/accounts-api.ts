import type {
  AccountListResponse,
  TransactionPage,
  TransactionQuery,
} from '@microbank/shared/contracts';
import { apiFetch } from '@microbank/shared/api';

export function getAccounts(): Promise<AccountListResponse> {
  return apiFetch<AccountListResponse>('/accounts');
}

export function getTransactions(
  accountId: string,
  query: Partial<TransactionQuery>,
): Promise<TransactionPage> {
  return apiFetch<TransactionPage>(`/accounts/${accountId}/transactions`, {
    query: {
      page: query.page,
      pageSize: query.pageSize,
      from: query.from,
      to: query.to,
      category: query.category,
      q: query.q,
    },
  });
}

const CATEGORY_LABELS: Record<string, string> = {
  food: '餐飲',
  shopping: '購物',
  transport: '交通',
  utilities: '水電通訊',
  entertainment: '娛樂',
  transfer: '轉帳',
  salary: '薪資',
  fee: '手續費',
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function formatMoney(amount: number, currency: 'TWD' | 'USD'): string {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'TWD' ? 0 : 2,
  }).format(amount);
}
