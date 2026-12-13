import type { EventSearchFilters, IEventRepository, UpdateEventInput } from '../repositories/event.repository.js';
import { AppError, type EventRecord } from '../types/index.js';

export interface CreateEventDto {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export type UpdateEventDto = CreateEventDto;

export interface SearchEventsQuery {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: string;
}

export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  listUpcoming(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findAllUpcoming(new Date().toISOString());
  }

  searchEvents(query: SearchEventsQuery): EventRecord[] {
    const filters: EventSearchFilters = {
      q: query.q?.trim() || undefined,
      name: query.name?.trim() || undefined,
      venue: query.venue?.trim() || undefined,
      category: query.category?.trim() || undefined,
      includePast: query.includePast === 'true',
      nowIso: new Date().toISOString(),
    };

    if (query.startDate) {
      filters.startDate = this.parseValidDate(query.startDate, 'startDate');
    }

    if (query.endDate) {
      filters.endDate = this.parseValidDate(query.endDate, 'endDate');
    }

    if (query.minPrice !== undefined && query.minPrice !== '') {
      const minPrice = Number(query.minPrice);
      if (Number.isNaN(minPrice) || minPrice < 0) {
        throw new AppError('minPrice must be a non-negative number', 400);
      }
      filters.minPrice = minPrice;
    }

    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      const maxPrice = Number(query.maxPrice);
      if (Number.isNaN(maxPrice) || maxPrice < 0) {
        throw new AppError('maxPrice must be a non-negative number', 400);
      }
      filters.maxPrice = maxPrice;
    }

    return this.eventRepository.search(filters);
  }

  createEvent(dto: CreateEventDto): EventRecord {
    const eventCode = this.requireNonEmptyString(dto.eventCode, 'eventCode').toUpperCase();
    const name = this.requireNonEmptyString(dto.name, 'name');
    const venue = this.requireNonEmptyString(dto.venue, 'venue');
    const category = this.requireNonEmptyString(dto.category, 'category').toLowerCase();
    const dateTime = this.parseValidDate(dto.dateTime, 'dateTime');
    const ticketPrice = this.parseNonNegativeNumber(dto.ticketPrice, 'ticketPrice');
    const seatsAvailable = this.parseNonNegativeInteger(dto.seatsAvailable, 'seatsAvailable');

    const duplicate = this.eventRepository.findByEventCode(eventCode);
    if (duplicate) {
      throw new AppError(`An event with event code '${eventCode}' already exists`, 409);
    }

    const now = new Date().toISOString();
    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      createdAt: now,
      updatedAt: now,
    });
  }

  updateEvent(id: number, dto: UpdateEventDto): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const updates: UpdateEventInput = {
      updatedAt: new Date().toISOString(),
    };

    if (dto.eventCode !== undefined) {
      const normalizedCode = this.requireNonEmptyString(dto.eventCode, 'eventCode').toUpperCase();
      const conflict = this.eventRepository.findByEventCode(normalizedCode);
      if (conflict && conflict.id !== id) {
        throw new AppError(`An event with event code '${normalizedCode}' already exists`, 409);
      }
      updates.eventCode = normalizedCode;
    }

    if (dto.name !== undefined) {
      updates.name = this.requireNonEmptyString(dto.name, 'name');
    }

    if (dto.venue !== undefined) {
      updates.venue = this.requireNonEmptyString(dto.venue, 'venue');
    }

    if (dto.category !== undefined) {
      updates.category = this.requireNonEmptyString(dto.category, 'category').toLowerCase();
    }

    if (dto.dateTime !== undefined) {
      updates.dateTime = this.parseValidDate(dto.dateTime, 'dateTime');
    }

    if (dto.ticketPrice !== undefined) {
      updates.ticketPrice = this.parseNonNegativeNumber(dto.ticketPrice, 'ticketPrice');
    }

    if (dto.seatsAvailable !== undefined) {
      updates.seatsAvailable = this.parseNonNegativeInteger(dto.seatsAvailable, 'seatsAvailable');
    }

    const updated = this.eventRepository.update(id, updates);
    if (!updated) {
      throw new AppError('Event not found', 404);
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
  }

  private requireNonEmptyString(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new AppError(`${field} is required and must be a non-empty string`, 400);
    }
    return value.trim();
  }

  private parseValidDate(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new AppError(`${field} must be a valid ISO date-time string`, 400);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(`${field} must be a valid date-time`, 400);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(value: unknown, field: string): number {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
      throw new AppError(`${field} must be a non-negative number`, 400);
    }
    return Number(value.toFixed(2));
  }

  private parseNonNegativeInteger(value: unknown, field: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new AppError(`${field} must be a non-negative whole number`, 400);
    }
    return value;
  }
}
