import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TransactionQuerySchema } from '@microbank/shared/contracts';
import { ApiError } from '../errors';

const AccountParamsSchema = z.object({ id: z.string() });

export async function accountRoutes(app: FastifyInstance): Promise<void> {
  app.get('/accounts', { preHandler: [app.authenticate] }, async (req) => {
    const user = req.currentUser;
    if (!user.customerId) return { accounts: [] };
    return { accounts: app.store.accountsForCustomer(user.customerId) };
  });

  app.get('/accounts/:id/transactions', { preHandler: [app.authenticate] }, async (req) => {
    const { id } = AccountParamsSchema.parse(req.params);
    const query = TransactionQuerySchema.parse(req.query);
    const account = app.store.getAccount(id);
    const user = req.currentUser;
    if (user.role !== 'staff' && account.customerId !== user.customerId) {
      throw new ApiError(403, 'FORBIDDEN', 'Not your account');
    }
    return app.store.transactionsFor(id, query);
  });
}
