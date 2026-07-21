import type {
  Account,
  Customer,
  LoginRecord,
  Payee,
  Transaction,
  TransactionCategory,
  User,
} from '@microbank/shared/contracts';
import { makeRng } from './rng';

export interface SeedUser extends User {
  password: string;
}

export interface SeedData {
  users: SeedUser[];
  customers: Customer[];
  accounts: Account[];
  /** newest first, keyed by accountId */
  transactions: Map<string, Transaction[]>;
  payees: Payee[];
  loginRecords: Map<string, LoginRecord[]>;
}

/** Fixed anchor so seeded data never depends on the wall clock. */
export const SEED_ANCHOR = new Date('2026-07-01T00:00:00Z');
/** Demo login OTP (documented in the README; overridable via env). */
export const LOGIN_OTP = process.env['LOGIN_OTP'] ?? '000000';

const MERCHANTS: Record<TransactionCategory, string[]> = {
  food: ['全聯福利中心', '7-ELEVEN', '星巴克', '摩斯漢堡', '鼎泰豐', 'foodpanda', 'Uber Eats'],
  shopping: ['momo購物網', '蝦皮購物', 'PChome 24h', '誠品書店', 'UNIQLO', 'IKEA'],
  transport: ['台灣大車隊', '悠遊卡自動加值', '台灣高鐵', '中油直營站', 'Uber'],
  utilities: ['台灣電力公司', '台北自來水', '中華電信', '台灣大哥大'],
  entertainment: ['Netflix', 'Spotify', 'Steam', '威秀影城', 'YouTube Premium'],
  transfer: ['網路銀行轉帳', '約定帳號轉帳'],
  salary: ['薪資轉帳'],
  fee: ['跨行手續費', '帳戶管理費'],
};

const DEBIT_CATEGORIES: TransactionCategory[] = [
  'food',
  'shopping',
  'transport',
  'utilities',
  'entertainment',
  'transfer',
  'fee',
];

function isoAt(daysAgo: number, hour: number, minute: number): string {
  const d = new Date(SEED_ANCHOR);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildSeed(): SeedData {
  const rng = makeRng(42);

  const customers: Customer[] = [
    {
      id: 'c-001',
      name: '陳小美',
      email: 'amy.chen@example.com',
      phone: '0912-345-678',
      status: 'active',
      createdAt: '2021-03-15T08:00:00.000Z',
    },
    {
      id: 'c-002',
      name: '林大衛',
      email: 'david.lin@example.com',
      phone: '0922-333-444',
      status: 'active',
      createdAt: '2019-11-02T08:00:00.000Z',
    },
    {
      id: 'c-003',
      name: '張雅婷',
      email: 'yating.chang@example.com',
      phone: '0933-555-666',
      status: 'active',
      createdAt: '2023-06-20T08:00:00.000Z',
    },
  ];

  const users: SeedUser[] = [
    {
      id: 'u-amy',
      username: 'amy',
      displayName: '陳小美',
      role: 'customer',
      customerId: 'c-001',
      password: 'demo1234',
    },
    {
      id: 'u-david',
      username: 'david',
      displayName: '林大衛',
      role: 'customer',
      customerId: 'c-002',
      password: 'demo1234',
    },
    {
      id: 'u-staff',
      username: 'staff',
      displayName: '王行員',
      role: 'staff',
      password: 'staff1234',
    },
  ];

  const accounts: Account[] = [];
  const transactions = new Map<string, Transaction[]>();

  for (const customer of customers) {
    const n = customer.id.slice(-3);
    const defs: Array<Pick<Account, 'type' | 'name' | 'currency' | 'number'>> = [
      { type: 'checking', name: '活期存款', currency: 'TWD', number: `012-00${n}-115678` },
      { type: 'foreign_currency', name: '外幣帳戶 (USD)', currency: 'USD', number: `012-00${n}-227789` },
      { type: 'credit_card', name: '御璽信用卡', currency: 'TWD', number: `4147-63**-****-9${n}0` },
    ];
    for (const def of defs) {
      const account: Account = {
        id: `a-${n}-${def.type}`,
        customerId: customer.id,
        status: 'active',
        balance: 0,
        ...def,
      };
      const txns = buildTransactions(rng, account);
      account.balance = txns[0]?.balanceAfter ?? 0;
      accounts.push(account);
      transactions.set(account.id, txns);
    }
  }

  const payees: Payee[] = [
    {
      id: 'p-001',
      ownerUserId: 'u-amy',
      name: '林大衛',
      bankCode: '012',
      accountNumber: '0120021156789012',
      nickname: '房租',
    },
    {
      id: 'p-002',
      ownerUserId: 'u-amy',
      name: '張雅婷',
      bankCode: '822',
      accountNumber: '8220031122334455',
      nickname: '分帳夥伴',
    },
    {
      id: 'p-003',
      ownerUserId: 'u-david',
      name: '陳小美',
      bankCode: '012',
      accountNumber: '0120011156781234',
    },
  ].map((p) => ({ ...p, accountNumber: p.accountNumber.slice(0, 12) }));

  const loginRecords = new Map<string, LoginRecord[]>();
  const devices = ['iPhone 16 / MicroBank App', 'Chrome on macOS', 'Safari on iPadOS', 'Edge on Windows 11'];
  for (const customer of customers) {
    const records: LoginRecord[] = [];
    for (let i = 0; i < 8; i++) {
      records.push({
        at: isoAt(rng.int(0, 30), rng.int(0, 23), rng.int(0, 59)),
        ip: `114.32.${rng.int(1, 254)}.${rng.int(1, 254)}`,
        device: rng.pick(devices),
        success: rng.chance(0.9),
      });
    }
    records.sort((a, b) => b.at.localeCompare(a.at));
    loginRecords.set(customer.id, records);
  }

  return { users, customers, accounts, transactions, payees, loginRecords };
}

function buildTransactions(rng: ReturnType<typeof makeRng>, account: Account): Transaction[] {
  const count = rng.int(55, 70);
  const isUsd = account.currency === 'USD';
  const isCard = account.type === 'credit_card';

  // chronological first (oldest → newest), then reversed for storage
  const drafts: Array<Omit<Transaction, 'balanceAfter'>> = [];
  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor((count - 1 - i) * (120 / count)) + rng.int(0, 1);
    const category = rng.pick(DEBIT_CATEGORIES);
    const amount = isUsd
      ? -rng.int(5, 400) - rng.int(0, 99) / 100
      : -rng.int(60, isCard ? 8000 : 3500);
    drafts.push({
      id: `t-${account.id}-${String(i).padStart(3, '0')}`,
      accountId: account.id,
      date: isoAt(daysAgo, rng.int(1, 14), rng.int(0, 59)),
      amount,
      merchant: rng.pick(MERCHANTS[category]),
      category,
    });
  }
  // monthly salary / payment credits for checking accounts
  if (account.type === 'checking') {
    for (const daysAgo of [5, 35, 65, 95]) {
      drafts.push({
        id: `t-${account.id}-sal-${daysAgo}`,
        accountId: account.id,
        date: isoAt(daysAgo, 2, 0),
        amount: 62000,
        merchant: '薪資轉帳',
        category: 'salary',
        memo: '月薪',
      });
    }
  }
  if (isUsd) {
    for (const daysAgo of [20, 80]) {
      drafts.push({
        id: `t-${account.id}-fx-${daysAgo}`,
        accountId: account.id,
        date: isoAt(daysAgo, 3, 30),
        amount: rng.int(500, 2000),
        merchant: '外幣轉入',
        category: 'transfer',
      });
    }
  }

  drafts.sort((a, b) => a.date.localeCompare(b.date));

  const opening = isCard ? 0 : isUsd ? rng.int(2000, 6000) : rng.int(150000, 320000);
  let balance = opening;
  const txns: Transaction[] = drafts.map((d) => {
    balance = Math.round((balance + d.amount) * 100) / 100;
    return { ...d, balanceAfter: balance };
  });

  txns.reverse(); // newest first
  return txns;
}
