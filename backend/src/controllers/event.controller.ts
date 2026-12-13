import type { NextFunction, Response } from 'express';
import type { EventService, SearchEventsQuery } from '../services/event.service.js';
import type { AuthenticatedRequest } from '../types/index.js';
import { parsePositiveId } from '../utils/validation.js';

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
      const id = parsePositiveId(req.params.id, 'event ID');
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveId(req.params.id, 'event ID');
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };
}
