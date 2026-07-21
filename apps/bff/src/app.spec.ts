import { beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app';

let app: FastifyInstance;

beforeEach(async () => {
  app = buildApp();
  await app.ready();
});

async function login(username = 'amy', password = 'demo1234', otp = '000000') {
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { username, password, otp },
  });
  return res;
}

async function authHeaders(username = 'amy') {
  const password = username === 'staff' ? 'staff1234' : 'demo1234';
  const res = await login(username, password);
  const { accessToken } = res.json();
  return { authorization: `Bearer ${accessToken}` };
}

describe('auth', () => {
  it('logs in with valid credentials and returns a token pair', async () => {
    const res = await login();
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.accessToken).toBeTruthy();
    expect(body.user).toMatchObject({ username: 'amy', role: 'customer', customerId: 'c-001' });
  });

  it('rejects a wrong password with the unified error format', async () => {
    const res = await login('amy', 'wrong');
    expect(res.statusCode).toBe(401);
    expect(res.json().error).toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('rejects a wrong otp', async () => {
    const res = await login('amy', 'demo1234', '999999');
    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('OTP_INVALID');
  });

  it('rejects malformed bodies with VALIDATION_ERROR and zod issues', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/login', payload: { username: 'amy' } });
    expect(res.statusCode).toBe(400);
    const { error } = res.json();
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details.length).toBeGreaterThan(0);
  });

  it('refreshes an access token', async () => {
    const { refreshToken } = (await login()).json();
    const res = await app.inject({ method: 'POST', url: '/auth/refresh', payload: { refreshToken } });
    expect(res.statusCode).toBe(200);
    expect(res.json().accessToken).toBeTruthy();
  });

  it('rejects using a refresh token as an access token', async () => {
    const { refreshToken } = (await login()).json();
    const res = await app.inject({
      method: 'GET',
      url: '/accounts',
      headers: { authorization: `Bearer ${refreshToken}` },
    });
    expect(res.statusCode).toBe(401);
  });
});

describe('accounts', () => {
  it('requires auth', async () => {
    const res = await app.inject({ method: 'GET', url: '/accounts' });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe('UNAUTHORIZED');
  });

  it('returns the three seeded accounts for amy', async () => {
    const res = await app.inject({ method: 'GET', url: '/accounts', headers: await authHeaders() });
    expect(res.statusCode).toBe(200);
    const { accounts } = res.json();
    expect(accounts).toHaveLength(3);
    expect(accounts.map((a: { type: string }) => a.type).sort()).toEqual([
      'checking',
      'credit_card',
      'foreign_currency',
    ]);
  });

  it('pages and filters transactions', async () => {
    const headers = await authHeaders();
    const res = await app.inject({
      method: 'GET',
      url: '/accounts/a-001-checking/transactions?page=1&pageSize=10&category=salary',
      headers,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items.every((t: { category: string }) => t.category === 'salary')).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(4);
  });

  it("blocks a customer from another customer's account", async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/accounts/a-002-checking/transactions',
      headers: await authHeaders('amy'),
    });
    expect(res.statusCode).toBe(403);
  });
});

describe('transfers', () => {
  it('runs the full OTP flow and updates the balance', async () => {
    const headers = await authHeaders();
    const before = (await app.inject({ method: 'GET', url: '/accounts', headers }))
      .json()
      .accounts.find((a: { id: string }) => a.id === 'a-001-checking');

    const initiate = await app.inject({
      method: 'POST',
      url: '/transfers',
      headers,
      payload: { fromAccountId: 'a-001-checking', payeeId: 'p-001', amount: 1000, memo: '房租' },
    });
    expect(initiate.statusCode).toBe(201);
    const { transfer, otpHint } = initiate.json();
    expect(transfer.status).toBe('pending_otp');

    const wrong = await app.inject({
      method: 'POST',
      url: `/transfers/${transfer.id}/confirm`,
      headers,
      payload: { otp: otpHint === '111111' ? '222222' : '111111' },
    });
    expect(wrong.statusCode).toBe(422);
    expect(wrong.json().error.code).toBe('OTP_INVALID');

    const confirm = await app.inject({
      method: 'POST',
      url: `/transfers/${transfer.id}/confirm`,
      headers,
      payload: { otp: otpHint },
    });
    expect(confirm.statusCode).toBe(200);
    const body = confirm.json();
    expect(body.transfer.status).toBe('completed');
    expect(body.newBalance).toBeCloseTo(before.balance - 1000, 2);
  });

  it('rejects transfers above the balance', async () => {
    const headers = await authHeaders();
    const res = await app.inject({
      method: 'POST',
      url: '/transfers',
      headers,
      payload: { fromAccountId: 'a-001-checking', payeeId: 'p-001', amount: 99999999 },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('INSUFFICIENT_FUNDS');
  });
});

describe('payees', () => {
  it('supports CRUD', async () => {
    const headers = await authHeaders();
    const created = await app.inject({
      method: 'POST',
      url: '/payees',
      headers,
      payload: { name: '測試對象', bankCode: '822', accountNumber: '8220011122334' },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().payee.id;

    const updated = await app.inject({
      method: 'PUT',
      url: `/payees/${id}`,
      headers,
      payload: { nickname: '測試暱稱' },
    });
    expect(updated.json().payee.nickname).toBe('測試暱稱');

    const deleted = await app.inject({ method: 'DELETE', url: `/payees/${id}`, headers });
    expect(deleted.statusCode).toBe(204);

    const list = await app.inject({ method: 'GET', url: '/payees', headers });
    expect(list.json().payees.some((p: { id: string }) => p.id === id)).toBe(false);
  });
});

describe('admin', () => {
  it('forbids customers', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/admin/customers',
      headers: await authHeaders('amy'),
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('FORBIDDEN');
  });

  it('lists and searches customers for staff', async () => {
    const headers = await authHeaders('staff');
    const res = await app.inject({ method: 'GET', url: '/admin/customers?q=陳', headers });
    expect(res.statusCode).toBe(200);
    expect(res.json().items).toHaveLength(1);
  });

  it('locks a customer, writes the audit log, and blocks their login', async () => {
    const headers = await authHeaders('staff');
    const lock = await app.inject({
      method: 'POST',
      url: '/admin/customers/c-001/lock',
      headers,
      payload: { locked: true, reason: '可疑交易調查' },
    });
    expect(lock.statusCode).toBe(200);
    expect(lock.json().customer.status).toBe('locked');

    const blocked = await login('amy');
    expect(blocked.statusCode).toBe(403);
    expect(blocked.json().error.code).toBe('ACCOUNT_LOCKED');

    const audit = await app.inject({ method: 'GET', url: '/admin/audit-log', headers });
    expect(audit.json().items[0]).toMatchObject({
      action: 'customer.lock',
      targetId: 'c-001',
      reason: '可疑交易調查',
    });
  });
});
