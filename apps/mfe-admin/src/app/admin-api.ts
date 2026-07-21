import type {
  AuditLogPage,
  Customer,
  CustomerDetail,
  CustomerPage,
} from '@microbank/shared/contracts';
import { apiFetch } from '@microbank/shared/api';

export function getCustomers(query: { page?: number; q?: string }): Promise<CustomerPage> {
  return apiFetch<CustomerPage>('/admin/customers', {
    query: { page: query.page, pageSize: 10, q: query.q },
  });
}

export function getCustomerDetail(id: string): Promise<CustomerDetail> {
  return apiFetch<CustomerDetail>(`/admin/customers/${id}`);
}

export function lockCustomer(
  id: string,
  locked: boolean,
  reason: string,
): Promise<{ customer: Customer }> {
  return apiFetch<{ customer: Customer }>(`/admin/customers/${id}/lock`, {
    method: 'POST',
    body: { locked, reason },
  });
}

export function resetOtp(id: string, reason: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/admin/customers/${id}/reset-otp`, {
    method: 'POST',
    body: { reason },
  });
}

export function getAuditLog(page: number): Promise<AuditLogPage> {
  return apiFetch<AuditLogPage>('/admin/audit-log', { query: { page, pageSize: 10 } });
}

export function formatDateTime(iso: string): string {
  return iso.replace('T', ' ').slice(0, 16);
}
