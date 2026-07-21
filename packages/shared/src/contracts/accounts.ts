import { z } from 'zod';
import { IsoDateTimeSchema, PaginationQuerySchema, paginatedSchema } from './common';

export const AccountTypeSchema = z.enum(['checking', 'foreign_currency', 'credit_card']);
export type AccountType = z.infer<typeof AccountTypeSchema>;

export const AccountStatusSchema = z.enum(['active', 'locked']);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const AccountSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  type: AccountTypeSchema,
  name: z.string(),
  number: z.string(),
  currency: z.enum(['TWD', 'USD']),
  /** for credit cards this is the outstanding (negative) balance */
  balance: z.number(),
  status: AccountStatusSchema,
});
export type Account = z.infer<typeof AccountSchema>;

export const TRANSACTION_CATEGORIES = [
  'food',
  'shopping',
  'transport',
  'utilities',
  'entertainment',
  'transfer',
  'salary',
  'fee',
] as const;
export const TransactionCategorySchema = z.enum(TRANSACTION_CATEGORIES);
export type TransactionCategory = z.infer<typeof TransactionCategorySchema>;

export const TransactionSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  date: IsoDateTimeSchema,
  /** negative = debit, positive = credit */
  amount: z.number(),
  balanceAfter: z.number(),
  merchant: z.string(),
  category: TransactionCategorySchema,
  memo: z.string().optional(),
});
export type Transaction = z.infer<typeof TransactionSchema>;

export const TransactionQuerySchema = PaginationQuerySchema.extend({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  category: TransactionCategorySchema.optional(),
  q: z.string().optional(),
});
export type TransactionQuery = z.infer<typeof TransactionQuerySchema>;

export const AccountListResponseSchema = z.object({ accounts: z.array(AccountSchema) });
export type AccountListResponse = z.infer<typeof AccountListResponseSchema>;

export const TransactionPageSchema = paginatedSchema(TransactionSchema);
export type TransactionPage = z.infer<typeof TransactionPageSchema>;
