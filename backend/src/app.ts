import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseConnection } from './config/database.js';
import { SqliteUserRepository } from './repositories/user.repository.js';
import { AuthService } from './services/auth.service.js';
import { AuthController } from './controllers/auth.controller.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { errorHandler } from './middlewares/error.middleware.js';

/**
 * Builds the Express application with injected SQLite database dependencies.
 */
export function createApp(db: DatabaseConnection): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const userRepository = new SqliteUserRepository(db);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);
  return app;
}
