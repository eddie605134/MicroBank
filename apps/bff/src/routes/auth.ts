import type { FastifyInstance } from 'fastify';
import {
  LoginRequestSchema,
  RefreshRequestSchema,
  TokenPairSchema,
} from '@microbank/shared/contracts';
import { ApiError } from '../errors';
import { LOGIN_OTP } from '../data/seed';
import type { JwtPayload } from '../app';

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/login', async (req) => {
    const body = LoginRequestSchema.parse(req.body);
    const user = app.store.authenticate(body.username, body.password);
    if (body.otp !== LOGIN_OTP) {
      if (user.customerId) app.store.recordLogin(user.customerId, false);
      throw new ApiError(422, 'OTP_INVALID', 'The OTP code is incorrect');
    }
    if (user.customerId) app.store.recordLogin(user.customerId, true);

    const accessToken = app.jwt.sign({ sub: user.id, type: 'access' }, { expiresIn: ACCESS_TTL });
    const refreshToken = app.jwt.sign({ sub: user.id, type: 'refresh' }, { expiresIn: REFRESH_TTL });
    return TokenPairSchema.parse({ accessToken, refreshToken, user });
  });

  app.post('/refresh', async (req) => {
    const body = RefreshRequestSchema.parse(req.body);
    let payload: JwtPayload;
    try {
      payload = app.jwt.verify<JwtPayload>(body.refreshToken);
    } catch {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }
    if (payload.type !== 'refresh') {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not a refresh token');
    }
    const user = app.store.getUser(payload.sub);
    const accessToken = app.jwt.sign({ sub: user.id, type: 'access' }, { expiresIn: ACCESS_TTL });
    return TokenPairSchema.parse({ accessToken, refreshToken: body.refreshToken, user });
  });
}
