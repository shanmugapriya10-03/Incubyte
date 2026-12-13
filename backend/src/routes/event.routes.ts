import { Router } from 'express';
import type { EventController } from '../controllers/event.controller.js';
import type { BookingController } from '../controllers/booking.controller.js';
import { authenticate, authorizeAdmin } from '../middlewares/auth.middleware.js';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.list);
  router.post('/', authorizeAdmin, eventController.create);
  router.put('/:id', authorizeAdmin, eventController.update);
  router.delete('/:id', authorizeAdmin, eventController.remove);

  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', authorizeAdmin, bookingController.addSeats);

  return router;
}
