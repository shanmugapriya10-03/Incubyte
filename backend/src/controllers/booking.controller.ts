import type { NextFunction, Response } from 'express';
import type { BookingService } from '../services/booking.service.js';
import type { AuthenticatedRequest } from '../types/index.js';
import { parsePositiveId } from '../utils/validation.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const result = this.bookingService.bookTickets(req.user!.userId, eventId, req.body?.tickets);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveId(req.params.id, 'event ID');
      const event = this.bookingService.addSeats(eventId, req.body?.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  myBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const bookings = this.bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const bookingId = parsePositiveId(req.params.id, 'booking ID');
      const result = this.bookingService.cancelBooking(bookingId, req.user!.userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
