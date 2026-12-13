import type { IBookingRepository } from '../repositories/booking.repository.js';
import type { IEventRepository } from '../repositories/event.repository.js';
import { AppError, type BookingRecord, type BookingWithEvent, type EventRecord } from '../types/index.js';
import type { TransactionRunner } from '../utils/transaction.js';
import { parseWholeNumber } from '../utils/validation.js';

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
    private readonly runInTransaction: TransactionRunner
  ) {}

  bookTickets(userId: number, eventId: number, rawTickets: unknown): BookTicketsResult {
    const tickets = parseWholeNumber(rawTickets, 'tickets', 1);

    return this.runInTransaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new AppError('Cannot book tickets for a past event whose date and time have already passed', 400);
      }

      if (tickets > event.seatsAvailable) {
        throw new AppError(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
          400
        );
      }

      const nowIso = new Date().toISOString();
      const updatedEvent = this.eventRepository.adjustSeats(eventId, -tickets, nowIso);
      if (!updatedEvent) {
        throw new AppError('Unable to reserve seats for this event', 400);
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      const booking = this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: nowIso,
        status: 'confirmed',
      });

      return { booking, event: updatedEvent };
    });
  }

  addSeats(eventId: number, rawSeats: unknown): EventRecord {
    const seats = parseWholeNumber(rawSeats, 'seats', 1);

    return this.runInTransaction(() => {
      const existing = this.eventRepository.findById(eventId);
      if (!existing) {
        throw new AppError('Event not found', 404);
      }

      const updated = this.eventRepository.adjustSeats(eventId, seats, new Date().toISOString());
      if (!updated) {
        throw new AppError('Failed to add seats to event', 400);
      }
      return updated;
    });
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(bookingId: number, userId: number): BookTicketsResult {
    return this.runInTransaction(() => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('Only the user who made this booking can cancel it', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('Booking is already cancelled', 400);
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new AppError('Associated event not found', 404);
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new AppError('Cannot cancel a booking after the event has already started', 400);
      }

      const cancelledBooking = this.bookingRepository.markCancelled(bookingId);
      if (!cancelledBooking) {
        throw new AppError('Booking is already cancelled', 400);
      }

      const updatedEvent = this.eventRepository.adjustSeats(
        booking.eventId,
        booking.tickets,
        new Date().toISOString()
      );
      if (!updatedEvent) {
        throw new AppError('Failed to return seats to event', 500);
      }

      return { booking: cancelledBooking, event: updatedEvent };
    });
  }
}
