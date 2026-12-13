import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseConnection } from './config/database.js';
import { SqliteUserRepository } from './repositories/user.repository.js';
import { SqliteEventRepository } from './repositories/event.repository.js';
import { AuthService } from './services/auth.service.js';
import { EventService } from './services/event.service.js';
import { AuthController } from './controllers/auth.controller.js';
import { EventController } from './controllers/event.controller.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createEventRouter } from './routes/event.routes.js';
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
  const eventRepository = new SqliteEventRepository(db);

  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController));

  app.use(errorHandler);
  return app;
}
