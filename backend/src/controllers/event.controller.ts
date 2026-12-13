import type { NextFunction, Response } from 'express';
import type { EventService, SearchEventsQuery } from '../services/event.service.js';
import { AppError, type AuthenticatedRequest } from '../types/index.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const query = req.query as SearchEventsQuery;
      const includePast = query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.searchEvents({
        ...query,
        includePast: includePast ? 'true' : undefined,
      });
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  create = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  update = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseId(req.params.id);
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseId(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  private parseId(rawId: string | string[]): number {
    const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
    const id = Number(idStr);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid event ID', 400);
    }
    return id;
  }
}
