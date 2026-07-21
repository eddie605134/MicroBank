import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

export const PayeeSchema = z.object({
  id: z.string(),
  ownerUserId: z.string(),
  name: z.string(),
  bankCode: z.string().regex(/^\d{3}$/),
  accountNumber: z.string().regex(/^\d{10,14}$/),
  nickname: z.string().optional(),
});
export type Payee = z.infer<typeof PayeeSchema>;

export const CreatePayeeSchema = PayeeSchema.omit({ id: true, ownerUserId: true });
export type CreatePayee = z.infer<typeof CreatePayeeSchema>;

export const UpdatePayeeSchema = CreatePayeeSchema.partial();
export type UpdatePayee = z.infer<typeof UpdatePayeeSchema>;

export const TransferRequestSchema = z.object({
  fromAccountId: z.string(),
  /** either an existing payee… */
  payeeId: z.string().optional(),
  /** …or a one-off recipient */
  recipient: z
    .object({
      name: z.string().min(1),
      bankCode: z.string().regex(/^\d{3}$/),
      accountNumber: z.string().regex(/^\d{10,14}$/),
    })
    .optional(),
  amount: z.number().positive().multipleOf(0.01),
  memo: z.string().max(100).optional(),
});
export type TransferRequest = z.infer<typeof TransferRequestSchema>;

export const TransferStatusSchema = z.enum(['pending_otp', 'completed', 'failed', 'expired']);
export type TransferStatus = z.infer<typeof TransferStatusSchema>;

export const TransferSchema = z.object({
  id: z.string(),
  userId: z.string(),
  fromAccountId: z.string(),
  recipientName: z.string(),
  recipientBankCode: z.string(),
  recipientAccountNumber: z.string(),
  amount: z.number(),
  memo: z.string().optional(),
  status: TransferStatusSchema,
  createdAt: IsoDateTimeSchema,
  completedAt: IsoDateTimeSchema.optional(),
});
export type Transfer = z.infer<typeof TransferSchema>;

export const TransferInitiateResponseSchema = z.object({
  transfer: TransferSchema,
  /** demo only: the "sms" OTP is returned so the UI can show it */
  otpHint: z.string(),
});
export type TransferInitiateResponse = z.infer<typeof TransferInitiateResponseSchema>;

export const TransferConfirmSchema = z.object({
  otp: z.string().regex(/^\d{6}$/),
});
export type TransferConfirm = z.infer<typeof TransferConfirmSchema>;

export const TransferConfirmResponseSchema = z.object({
  transfer: TransferSchema,
  /** balance of the source account after completion */
  newBalance: z.number(),
});
export type TransferConfirmResponse = z.infer<typeof TransferConfirmResponseSchema>;
