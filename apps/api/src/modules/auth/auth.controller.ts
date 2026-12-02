import type { Request, Response } from 'express';
import { ERROR_CODES } from '@railway/contracts';
import { UnauthenticatedError } from '../../lib/errors';
import * as authService from './auth.service';

/** POST /auth/register → 201 UserPublic. */
export async function register(req: Request, res: Response): Promise<void> {
  const user = await authService.register(req.body);
  res.status(201).json(user);
}

/** POST /auth/login → 200 token pair (rate-limited in the route). */
export async function login(req: Request, res: Response): Promise<void> {
  const tokens = await authService.login(req.body);
  res.status(200).json(tokens);
}

/** POST /auth/refresh → 200 rotated pair. */
export async function refresh(req: Request, res: Response): Promise<void> {
  const tokens = await authService.refresh(req.body.refreshToken);
  res.status(200).json(tokens);
}

/** POST /auth/logout → 204, always. */
export async function logout(req: Request, res: Response): Promise<void> {
  await authService.logout(req.headers.authorization);
  res.status(204).end();
}

/** GET /auth/me → 200 UserPublic (authenticate middleware attached the user). */
export async function me(req: Request, res: Response): Promise<void> {
  if (req.user === undefined) {
    // Defensive: /auth/me is mounted behind authenticate.
    throw new UnauthenticatedError(ERROR_CODES.TOKEN_INVALID, 'Sign in required.');
  }
  const user = await authService.me(req.user.id);
  res.status(200).json(user);
}
