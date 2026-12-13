import { Router } from 'express';
import type { EventController } from '../controllers/event.controller.js';
import { authenticate, authorizeAdmin } from '../middlewares/auth.middleware.js';

export function createEventRouter(eventController: EventController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.list);
  router.post('/', authorizeAdmin, eventController.create);
  router.put('/:id', authorizeAdmin, eventController.update);
  router.delete('/:id', authorizeAdmin, eventController.remove);

  return router;
}
