import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CreatePayeeSchema, UpdatePayeeSchema } from '@microbank/shared/contracts';

const PayeeParamsSchema = z.object({ id: z.string() });

export async function payeeRoutes(app: FastifyInstance): Promise<void> {
  app.get('/payees', { preHandler: [app.authenticate] }, async (req) => {
    return { payees: app.store.payeesFor(req.currentUser.id) };
  });

  app.post('/payees', { preHandler: [app.authenticate] }, async (req, reply) => {
    const body = CreatePayeeSchema.parse(req.body);
    reply.status(201);
    return { payee: app.store.createPayee(req.currentUser.id, body) };
  });

  app.put('/payees/:id', { preHandler: [app.authenticate] }, async (req) => {
    const { id } = PayeeParamsSchema.parse(req.params);
    const body = UpdatePayeeSchema.parse(req.body);
    return { payee: app.store.updatePayee(req.currentUser.id, id, body) };
  });

  app.delete('/payees/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = PayeeParamsSchema.parse(req.params);
    app.store.deletePayee(req.currentUser.id, id);
    reply.status(204);
  });
}
