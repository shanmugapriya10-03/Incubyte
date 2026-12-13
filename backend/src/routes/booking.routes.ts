import { Router } from 'express';
import type { BookingController } from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

export function createBookingRouter(bookingController: BookingController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
