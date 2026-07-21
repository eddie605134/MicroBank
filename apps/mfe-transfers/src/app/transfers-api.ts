import type {
  AccountListResponse,
  CreatePayee,
  Payee,
  TransferConfirmResponse,
  TransferInitiateResponse,
  TransferRequest,
  UpdatePayee,
} from '@microbank/shared/contracts';
import { apiFetch } from '@microbank/shared/api';

export function getAccounts(): Promise<AccountListResponse> {
  return apiFetch<AccountListResponse>('/accounts');
}

export function getPayees(): Promise<{ payees: Payee[] }> {
  return apiFetch<{ payees: Payee[] }>('/payees');
}

export function createPayee(input: CreatePayee): Promise<{ payee: Payee }> {
  return apiFetch<{ payee: Payee }>('/payees', { method: 'POST', body: input });
}

export function updatePayee(id: string, input: UpdatePayee): Promise<{ payee: Payee }> {
  return apiFetch<{ payee: Payee }>(`/payees/${id}`, { method: 'PUT', body: input });
}

export function deletePayee(id: string): Promise<void> {
  return apiFetch<void>(`/payees/${id}`, { method: 'DELETE' });
}

export function initiateTransfer(input: TransferRequest): Promise<TransferInitiateResponse> {
  return apiFetch<TransferInitiateResponse>('/transfers', { method: 'POST', body: input });
}

export function confirmTransfer(id: string, otp: string): Promise<TransferConfirmResponse> {
  return apiFetch<TransferConfirmResponse>(`/transfers/${id}/confirm`, {
    method: 'POST',
    body: { otp },
  });
}

export function formatTwd(amount: number): string {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    minimumFractionDigits: 0,
  }).format(amount);
}
