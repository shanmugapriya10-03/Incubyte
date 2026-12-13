import type { DatabaseConnection } from './database.js';
import { SqliteEventRepository } from '../repositories/event.repository.js';

function daysAheadIso(days: number, hour = 19): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates initial demo events when the events table is empty (used at server startup).
 */
export function seedSampleEvents(db: DatabaseConnection): void {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
  if (countRow.count > 0) {
    return;
  }

  const repo = new SqliteEventRepository(db);
  const now = new Date().toISOString();

  const samples = [
    {
      eventCode: 'CON-2026-01',
      name: 'Aurora Synthwave Night',
      venue: 'Starlight Arena, San Francisco',
      category: 'concert',
      dateTime: daysAheadIso(6, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140,
    },
    {
      eventCode: 'TECH-2026-02',
      name: 'Craftsmanship & TDD Summit',
      venue: 'Moscone West Convention Hall',
      category: 'conference',
      dateTime: daysAheadIso(12, 9),
      ticketPrice: 199.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPO-2026-03',
      name: 'Bay Area Champions Cup Final',
      venue: 'Metro Olympic Stadium',
      category: 'sports',
      dateTime: daysAheadIso(18, 17),
      ticketPrice: 115.0,
      seatsAvailable: 320,
    },
    {
      eventCode: 'THE-2026-04',
      name: 'The Tempest — Modern Stage',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: daysAheadIso(9, 19),
      ticketPrice: 64.5,
      seatsAvailable: 42,
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Acoustic Sessions: Indie Collective',
      venue: 'Blue Note Lounge',
      category: 'concert',
      dateTime: daysAheadIso(4, 21),
      ticketPrice: 45.0,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'AI & Distributed Systems Forum',
      venue: 'Innovation Hub Auditorium',
      category: 'conference',
      dateTime: daysAheadIso(25, 10),
      ticketPrice: 149.0,
      seatsAvailable: 210,
    },
  ];

  for (const event of samples) {
    repo.create({
      ...event,
      createdAt: now,
      updatedAt: now,
    });
  }
}
