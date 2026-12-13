import type { DatabaseConnection } from '../config/database.js';
import type { BookingRecord, BookingStatus, BookingWithEvent } from '../types/index.js';

export interface CreateBookingInput {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface IBookingRepository {
  findById(id: number): BookingRecord | undefined;
  findByUserIdWithEvent(userId: number): BookingWithEvent[];
  create(input: CreateBookingInput): BookingRecord;
  markCancelled(id: number): BookingRecord | undefined;
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseConnection) {}

  findById(id: number): BookingRecord | undefined {
    const row = this.db
      .prepare('SELECT id, user_id, event_id, tickets, total_price, booked_at, status FROM bookings WHERE id = ?')
      .get(id) as unknown as BookingRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id,
           b.user_id,
           b.event_id,
           b.tickets,
           b.total_price,
           b.booked_at,
           b.status,
           e.event_code,
           e.name AS event_name,
           e.venue,
           e.category,
           e.date_time AS event_date_time,
           e.ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as unknown as BookingWithEventRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPrice: row.ticket_price,
    }));
  }

  create(input: CreateBookingInput): BookingRecord {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.userId,
        input.eventId,
        input.tickets,
        input.totalPrice,
        input.bookedAt,
        input.status
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord | undefined {
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
      .run(id);

    if (result.changes === 0) {
      return undefined;
    }

    return this.findById(id);
  }

  private mapRow(row: BookingRow): BookingRecord {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
    };
  }
}
