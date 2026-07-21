import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  TransferConfirmResponseSchema,
  TransferConfirmSchema,
  TransferInitiateResponseSchema,
  TransferRequestSchema,
} from '@microbank/shared/contracts';

const TransferParamsSchema = z.object({ id: z.string() });

export async function transferRoutes(app: FastifyInstance): Promise<void> {
  app.get('/transfers', { preHandler: [app.authenticate] }, async (req) => {
    return { transfers: app.store.transfersFor(req.currentUser.id) };
  });

  app.post('/transfers', { preHandler: [app.authenticate] }, async (req, reply) => {
    const body = TransferRequestSchema.parse(req.body);
    // simulated SMS OTP — deterministic enough for a demo, unique per transfer
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const transfer = app.store.initiateTransfer(req.currentUser, body, otp);
    reply.status(201);
    return TransferInitiateResponseSchema.parse({ transfer, otpHint: otp });
  });

  app.post('/transfers/:id/confirm', { preHandler: [app.authenticate] }, async (req) => {
    const { id } = TransferParamsSchema.parse(req.params);
    const { otp } = TransferConfirmSchema.parse(req.body);
    const result = app.store.confirmTransfer(req.currentUser.id, id, otp);
    return TransferConfirmResponseSchema.parse(result);
  });
}
