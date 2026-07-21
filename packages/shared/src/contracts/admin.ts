import { z } from 'zod';
import { IsoDateTimeSchema, PaginationQuerySchema, paginatedSchema } from './common';
import { AccountSchema } from './accounts';

export const CustomerStatusSchema = z.enum(['active', 'locked']);
export type CustomerStatus = z.infer<typeof CustomerStatusSchema>;

export const CustomerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  status: CustomerStatusSchema,
  createdAt: IsoDateTimeSchema,
});
export type Customer = z.infer<typeof CustomerSchema>;

export const CustomerQuerySchema = PaginationQuerySchema.extend({
  q: z.string().optional(),
  status: CustomerStatusSchema.optional(),
});
export type CustomerQuery = z.infer<typeof CustomerQuerySchema>;

export const CustomerPageSchema = paginatedSchema(CustomerSchema);
export type CustomerPage = z.infer<typeof CustomerPageSchema>;

export const LoginRecordSchema = z.object({
  at: IsoDateTimeSchema,
  ip: z.string(),
  device: z.string(),
  success: z.boolean(),
});
export type LoginRecord = z.infer<typeof LoginRecordSchema>;

export const CustomerDetailSchema = z.object({
  customer: CustomerSchema,
  accounts: z.array(AccountSchema),
  recentLogins: z.array(LoginRecordSchema),
});
export type CustomerDetail = z.infer<typeof CustomerDetailSchema>;

export const LockCustomerSchema = z.object({
  locked: z.boolean(),
  reason: z.string().min(1).max(200),
});
export type LockCustomer = z.infer<typeof LockCustomerSchema>;

export const ResetOtpSchema = z.object({
  reason: z.string().min(1).max(200),
});
export type ResetOtp = z.infer<typeof ResetOtpSchema>;

export const AUDIT_ACTIONS = ['customer.lock', 'customer.unlock', 'customer.reset_otp'] as const;
export const AuditActionSchema = z.enum(AUDIT_ACTIONS);
export type AuditAction = z.infer<typeof AuditActionSchema>;

export const AuditLogEntrySchema = z.object({
  id: z.string(),
  at: IsoDateTimeSchema,
  actorUserId: z.string(),
  actorName: z.string(),
  action: AuditActionSchema,
  targetType: z.literal('customer'),
  targetId: z.string(),
  reason: z.string(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

export const AuditLogQuerySchema = PaginationQuerySchema;
export const AuditLogPageSchema = paginatedSchema(AuditLogEntrySchema);
export type AuditLogPage = z.infer<typeof AuditLogPageSchema>;
