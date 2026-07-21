import { describe, expect, it } from 'vitest';
import {
  ErrorResponseSchema,
  LoginRequestSchema,
  PaginationQuerySchema,
  TransactionQuerySchema,
  TransferRequestSchema,
} from './index';

describe('contracts', () => {
  it('accepts a valid login request', () => {
    const r = LoginRequestSchema.safeParse({ username: 'amy', password: 'x', otp: '123456' });
    expect(r.success).toBe(true);
  });

  it('rejects a malformed otp', () => {
    const r = LoginRequestSchema.safeParse({ username: 'amy', password: 'x', otp: 'abc' });
    expect(r.success).toBe(false);
  });

  it('coerces pagination query strings and applies defaults', () => {
    expect(PaginationQuerySchema.parse({ page: '2' })).toEqual({ page: 2, pageSize: 20 });
  });

  it('validates transaction query filters', () => {
    const r = TransactionQuerySchema.safeParse({ from: '2026-01-01', category: 'food' });
    expect(r.success).toBe(true);
    expect(TransactionQuerySchema.safeParse({ category: 'nope' }).success).toBe(false);
  });

  it('rejects transfers with a non-positive amount', () => {
    const r = TransferRequestSchema.safeParse({ fromAccountId: 'a-1', payeeId: 'p-1', amount: 0 });
    expect(r.success).toBe(false);
  });

  it('shapes the unified error response', () => {
    const r = ErrorResponseSchema.parse({
      error: { code: 'VALIDATION_ERROR', message: 'bad input' },
    });
    expect(r.error.details).toEqual([]);
  });
});
