import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { ZodError } from 'zod';
import type { User } from '@microbank/shared/contracts';
import { ApiError } from './errors';
import { Store } from './data/store';
import { authRoutes } from './routes/auth';
import { accountRoutes } from './routes/accounts';
import { transferRoutes } from './routes/transfers';
import { payeeRoutes } from './routes/payees';
import { adminRoutes } from './routes/admin';

export interface JwtPayload {
  sub: string;
  type: 'access' | 'refresh';
}

declare module 'fastify' {
  interface FastifyInstance {
    store: Store;
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireStaff: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    currentUser: User;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}

export function buildApp(opts: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({
    logger: opts.logger
      ? { transport: undefined, level: 'info' }
      : false,
  });

  app.register(cors, { origin: true, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] });
  app.register(jwt, { secret: process.env['JWT_SECRET'] ?? 'microbank-demo-only-secret' });

  app.decorate('store', new Store());
  app.decorateRequest('currentUser');

  app.decorate('authenticate', async (req: FastifyRequest) => {
    let payload: JwtPayload;
    try {
      payload = await req.jwtVerify<JwtPayload>();
    } catch {
      throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid access token');
    }
    if (payload.type !== 'access') {
      throw new ApiError(401, 'UNAUTHORIZED', 'Refresh token cannot be used to access resources');
    }
    req.currentUser = app.store.getUser(payload.sub);
  });

  app.decorate('requireStaff', async (req: FastifyRequest) => {
    await app.authenticate(req, undefined as unknown as FastifyReply);
    if (req.currentUser.role !== 'staff') {
      throw new ApiError(403, 'FORBIDDEN', 'Staff role required');
    }
  });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ApiError) {
      return reply.status(err.statusCode).send({
        error: { code: err.code, message: err.message, details: err.details },
      });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Request validation failed', details: err.issues },
      });
    }
    req.log.error(err);
    return reply.status(500).send({
      error: { code: 'INTERNAL', message: 'Unexpected server error', details: [] },
    });
  });

  app.setNotFoundHandler((_req, reply) =>
    reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found', details: [] } }),
  );

  app.get('/health', async () => ({ status: 'ok' }));

  app.register(authRoutes, { prefix: '/auth' });
  app.register(accountRoutes);
  app.register(transferRoutes);
  app.register(payeeRoutes);
  app.register(adminRoutes, { prefix: '/admin' });

  return app;
}
