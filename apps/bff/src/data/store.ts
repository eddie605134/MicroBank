import type {
  Account,
  AuditAction,
  AuditLogEntry,
  CreatePayee,
  Customer,
  CustomerQuery,
  LoginRecord,
  Paginated,
  Payee,
  Transaction,
  TransactionQuery,
  Transfer,
  UpdatePayee,
  User,
} from '@microbank/shared/contracts';
import { ApiError } from '../errors';
import { buildSeed, type SeedUser } from './seed';

/** In-memory mock core banking. Reset by restarting the process. */
export class Store {
  private users: SeedUser[];
  private customers: Customer[];
  private accounts: Account[];
  private transactions: Map<string, Transaction[]>;
  private payees: Payee[];
  private loginRecords: Map<string, LoginRecord[]>;
  private transfers: Transfer[] = [];
  private transferOtps = new Map<string, string>();
  private auditLog: AuditLogEntry[] = [];
  private idCounter = 1;

  constructor() {
    const seed = buildSeed();
    this.users = seed.users;
    this.customers = seed.customers;
    this.accounts = seed.accounts;
    this.transactions = seed.transactions;
    this.payees = seed.payees;
    this.loginRecords = seed.loginRecords;
  }

  private nextId(prefix: string): string {
    return `${prefix}-${String(this.idCounter++).padStart(4, '0')}`;
  }

  // ── users / auth ──────────────────────────────────────────────

  authenticate(username: string, password: string): User {
    const user = this.users.find((u) => u.username === username);
    if (!user || user.password !== password) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid username or password');
    }
    if (user.customerId && this.getCustomer(user.customerId).status === 'locked') {
      throw new ApiError(403, 'ACCOUNT_LOCKED', 'This customer is locked. Contact the bank.');
    }
    const { password: _pw, ...safe } = user;
    return safe;
  }

  getUser(id: string): User {
    const user = this.users.find((u) => u.id === id);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Unknown user');
    const { password: _pw, ...safe } = user;
    return safe;
  }

  recordLogin(customerId: string, success: boolean): void {
    const records = this.loginRecords.get(customerId) ?? [];
    records.unshift({
      at: new Date().toISOString(),
      ip: '127.0.0.1',
      device: 'MicroBank Web (demo)',
      success,
    });
    this.loginRecords.set(customerId, records.slice(0, 20));
  }

  // ── accounts / transactions ───────────────────────────────────

  accountsForCustomer(customerId: string): Account[] {
    return this.accounts.filter((a) => a.customerId === customerId);
  }

  getAccount(id: string): Account {
    const account = this.accounts.find((a) => a.id === id);
    if (!account) throw new ApiError(404, 'NOT_FOUND', `Account ${id} not found`);
    return account;
  }

  transactionsFor(accountId: string, query: TransactionQuery): Paginated<Transaction> {
    let txns = this.transactions.get(accountId) ?? [];
    if (query.from) txns = txns.filter((t) => t.date >= `${query.from}T00:00:00.000Z`);
    if (query.to) txns = txns.filter((t) => t.date <= `${query.to}T23:59:59.999Z`);
    if (query.category) txns = txns.filter((t) => t.category === query.category);
    if (query.q) {
      const q = query.q.toLowerCase();
      txns = txns.filter(
        (t) => t.merchant.toLowerCase().includes(q) || t.memo?.toLowerCase().includes(q),
      );
    }
    return paginate(txns, query.page, query.pageSize);
  }

  // ── payees ────────────────────────────────────────────────────

  payeesFor(userId: string): Payee[] {
    return this.payees.filter((p) => p.ownerUserId === userId);
  }

  getPayee(userId: string, id: string): Payee {
    const payee = this.payees.find((p) => p.id === id && p.ownerUserId === userId);
    if (!payee) throw new ApiError(404, 'NOT_FOUND', `Payee ${id} not found`);
    return payee;
  }

  createPayee(userId: string, input: CreatePayee): Payee {
    const payee: Payee = { ...input, id: this.nextId('p'), ownerUserId: userId };
    this.payees.push(payee);
    return payee;
  }

  updatePayee(userId: string, id: string, input: UpdatePayee): Payee {
    const payee = this.getPayee(userId, id);
    Object.assign(payee, input);
    return payee;
  }

  deletePayee(userId: string, id: string): void {
    this.getPayee(userId, id);
    this.payees = this.payees.filter((p) => p.id !== id);
  }

  // ── transfers ─────────────────────────────────────────────────

  initiateTransfer(
    user: User,
    input: {
      fromAccountId: string;
      payeeId?: string;
      recipient?: { name: string; bankCode: string; accountNumber: string };
      amount: number;
      memo?: string;
    },
    otp: string,
  ): Transfer {
    const account = this.getAccount(input.fromAccountId);
    if (account.customerId !== user.customerId) {
      throw new ApiError(403, 'FORBIDDEN', 'Not your account');
    }
    if (account.status === 'locked') {
      throw new ApiError(403, 'ACCOUNT_LOCKED', 'Source account is locked');
    }
    if (account.type === 'credit_card') {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Cannot transfer from a credit card');
    }
    const recipient = input.payeeId
      ? this.getPayee(user.id, input.payeeId)
      : input.recipient;
    if (!recipient) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Provide payeeId or recipient');
    }
    if (account.balance < input.amount) {
      throw new ApiError(422, 'INSUFFICIENT_FUNDS', 'Balance is not enough for this transfer');
    }
    const transfer: Transfer = {
      id: this.nextId('tr'),
      userId: user.id,
      fromAccountId: account.id,
      recipientName: recipient.name,
      recipientBankCode: recipient.bankCode,
      recipientAccountNumber: recipient.accountNumber,
      amount: input.amount,
      memo: input.memo,
      status: 'pending_otp',
      createdAt: new Date().toISOString(),
    };
    this.transfers.unshift(transfer);
    this.transferOtps.set(transfer.id, otp);
    return transfer;
  }

  confirmTransfer(userId: string, transferId: string, otp: string): { transfer: Transfer; newBalance: number } {
    const transfer = this.transfers.find((t) => t.id === transferId && t.userId === userId);
    if (!transfer) throw new ApiError(404, 'NOT_FOUND', `Transfer ${transferId} not found`);
    if (transfer.status !== 'pending_otp') {
      throw new ApiError(409, 'CONFLICT', `Transfer already ${transfer.status}`);
    }
    const expected = this.transferOtps.get(transferId);
    if (otp !== expected) {
      throw new ApiError(422, 'OTP_INVALID', 'The OTP code is incorrect');
    }
    const account = this.getAccount(transfer.fromAccountId);
    if (account.balance < transfer.amount) {
      transfer.status = 'failed';
      throw new ApiError(422, 'INSUFFICIENT_FUNDS', 'Balance is not enough for this transfer');
    }
    account.balance = Math.round((account.balance - transfer.amount) * 100) / 100;
    const txns = this.transactions.get(account.id) ?? [];
    txns.unshift({
      id: this.nextId('t-live'),
      accountId: account.id,
      date: new Date().toISOString(),
      amount: -transfer.amount,
      balanceAfter: account.balance,
      merchant: `轉帳給 ${transfer.recipientName}`,
      category: 'transfer',
      memo: transfer.memo,
    });
    this.transactions.set(account.id, txns);
    transfer.status = 'completed';
    transfer.completedAt = new Date().toISOString();
    this.transferOtps.delete(transferId);
    return { transfer, newBalance: account.balance };
  }

  transfersFor(userId: string): Transfer[] {
    return this.transfers.filter((t) => t.userId === userId);
  }

  // ── admin ─────────────────────────────────────────────────────

  customers_(query: CustomerQuery): Paginated<Customer> {
    let list = this.customers;
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q),
      );
    }
    if (query.status) list = list.filter((c) => c.status === query.status);
    return paginate(list, query.page, query.pageSize);
  }

  getCustomer(id: string): Customer {
    const customer = this.customers.find((c) => c.id === id);
    if (!customer) throw new ApiError(404, 'NOT_FOUND', `Customer ${id} not found`);
    return customer;
  }

  customerDetail(id: string) {
    const customer = this.getCustomer(id);
    return {
      customer,
      accounts: this.accountsForCustomer(id),
      recentLogins: this.loginRecords.get(id) ?? [],
    };
  }

  setCustomerLock(id: string, locked: boolean): Customer {
    const customer = this.getCustomer(id);
    customer.status = locked ? 'locked' : 'active';
    for (const account of this.accountsForCustomer(id)) {
      account.status = customer.status;
    }
    return customer;
  }

  appendAudit(actor: User, action: AuditAction, targetId: string, reason: string): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: this.nextId('audit'),
      at: new Date().toISOString(),
      actorUserId: actor.id,
      actorName: actor.displayName,
      action,
      targetType: 'customer',
      targetId,
      reason,
    };
    this.auditLog.unshift(entry);
    return entry;
  }

  auditEntries(page: number, pageSize: number): Paginated<AuditLogEntry> {
    return paginate(this.auditLog, page, pageSize);
  }
}

function paginate<T>(items: T[], page: number, pageSize: number): Paginated<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total,
    totalPages,
  };
}
