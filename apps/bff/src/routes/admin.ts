import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  AuditLogQuerySchema,
  CustomerQuerySchema,
  LockCustomerSchema,
  ResetOtpSchema,
} from '@microbank/shared/contracts';

const CustomerParamsSchema = z.object({ id: z.string() });

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', app.requireStaff);

  app.get('/customers', async (req) => {
    const query = CustomerQuerySchema.parse(req.query);
    return app.store.customers_(query);
  });

  app.get('/customers/:id', async (req) => {
    const { id } = CustomerParamsSchema.parse(req.params);
    return app.store.customerDetail(id);
  });

  app.post('/customers/:id/lock', async (req) => {
    const { id } = CustomerParamsSchema.parse(req.params);
    const { locked, reason } = LockCustomerSchema.parse(req.body);
    const customer = app.store.setCustomerLock(id, locked);
    app.store.appendAudit(req.currentUser, locked ? 'customer.lock' : 'customer.unlock', id, reason);
    return { customer };
  });

  app.post('/customers/:id/reset-otp', async (req) => {
    const { id } = CustomerParamsSchema.parse(req.params);
    const { reason } = ResetOtpSchema.parse(req.body);
    app.store.getCustomer(id); // 404 if unknown
    app.store.appendAudit(req.currentUser, 'customer.reset_otp', id, reason);
    return { ok: true };
  });

  app.get('/audit-log', async (req) => {
    const { page, pageSize } = AuditLogQuerySchema.parse(req.query);
    return app.store.auditEntries(page, pageSize);
  });
}
