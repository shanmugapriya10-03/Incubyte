import type { NextFunction, Request, Response } from 'express';
import type { AuthService } from '../services/auth.service.js';
import type { AuthenticatedRequest } from '../types/index.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  me = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const user = this.authService.getProfile(req.user!.userId);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };
}
