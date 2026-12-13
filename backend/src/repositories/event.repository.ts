import type { DatabaseConnection } from '../config/database.js';
import type { EventRecord } from '../types/index.js';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
  updatedAt: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export interface IEventRepository {
  findAllUpcoming(nowIso: string): EventRecord[];
  findAll(): EventRecord[];
  search(filters: EventSearchFilters): EventRecord[];
  findById(id: number): EventRecord | undefined;
  findByEventCode(eventCode: string): EventRecord | undefined;
  create(input: CreateEventInput): EventRecord;
  update(id: number, input: UpdateEventInput): EventRecord | undefined;
  adjustSeats(id: number, delta: number, updatedAt: string): EventRecord | undefined;
  delete(id: number): boolean;
}

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export class SqliteEventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseConnection) {}

  findAllUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as unknown as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  findAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as unknown as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.q) {
      conditions.push(
        '(LOWER(name) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(event_code) LIKE ? OR LOWER(category) LIKE ?)'
      );
      const term = `%${filters.q.toLowerCase()}%`;
      params.push(term, term, term, term);
    }

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as unknown as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  findById(id: number): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as unknown as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findByEventCode(eventCode: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)')
      .get(eventCode) as unknown as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  create(input: CreateEventInput): EventRecord {
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode,
        input.name,
        input.venue,
        input.category,
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
        input.createdAt,
        input.updatedAt
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created event');
    }
    return created;
  }

  update(id: number, input: UpdateEventInput): EventRecord | undefined {
    const setClauses: string[] = [];
    const params: (string | number)[] = [];

    if (input.eventCode !== undefined) {
      setClauses.push('event_code = ?');
      params.push(input.eventCode);
    }
    if (input.name !== undefined) {
      setClauses.push('name = ?');
      params.push(input.name);
    }
    if (input.venue !== undefined) {
      setClauses.push('venue = ?');
      params.push(input.venue);
    }
    if (input.category !== undefined) {
      setClauses.push('category = ?');
      params.push(input.category);
    }
    if (input.dateTime !== undefined) {
      setClauses.push('date_time = ?');
      params.push(input.dateTime);
    }
    if (input.ticketPrice !== undefined) {
      setClauses.push('ticket_price = ?');
      params.push(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      setClauses.push('seats_available = ?');
      params.push(input.seatsAvailable);
    }

    setClauses.push('updated_at = ?');
    params.push(input.updatedAt);
    params.push(id);

    const result = this.db
      .prepare(`UPDATE events SET ${setClauses.join(', ')} WHERE id = ?`)
      .run(...params);

    if (result.changes === 0) {
      return undefined;
    }

    return this.findById(id);
  }

  adjustSeats(id: number, delta: number, updatedAt: string): EventRecord | undefined {
    const result = this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ? AND seats_available + ? >= 0'
      )
      .run(delta, updatedAt, id, delta);

    if (result.changes === 0) {
      return undefined;
    }

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private mapRow(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
