import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { initializeDatabase, type DatabaseConnection } from '../src/config/database.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let tmpDir: string;
  let db: DatabaseConnection;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-events-'));
    db = await initializeDatabase(path.join(tmpDir, 'test.db'));
    app = createApp(db);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventhub.com',
      password: 'Admin@123',
    });
    adminToken = adminLogin.body.token;

    const userReg = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
    });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('Authentication and Authorization', () => {
    it('rejects unauthenticated access to all event endpoints', async () => {
      expect((await request(app).get('/api/events')).status).toBe(401);
      expect((await request(app).get('/api/events/search?name=Jazz')).status).toBe(401);
      expect((await request(app).post('/api/events').send({})).status).toBe(401);
      expect((await request(app).put('/api/events/1').send({})).status).toBe(401);
      expect((await request(app).delete('/api/events/1')).status).toBe(401);
    });

    it('forbids standard users from creating, updating, or deleting events', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Blocked Event',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates a new event when requested by admin', async () => {
      const payload = {
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Convention Center',
        category: 'conference',
        dateTime: futureIso(10),
        ticketPrice: 149.5,
        seatsAvailable: 250,
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Convention Center',
        category: 'conference',
        ticketPrice: 149.5,
        seatsAvailable: 250,
      });
      expect(res.body.event.id).toBeDefined();
    });

    it('rejects duplicate event codes with 409 Conflict', async () => {
      const eventPayload = {
        eventCode: 'UNIQ-01',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 40,
        seatsAvailable: 80,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(eventPayload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...eventPayload, eventCode: 'uniq-01', name: 'Another Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });

    it('validates required fields, price, seats, and dateTime', async () => {
      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Seats',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 25,
          seatsAvailable: -5,
        });
      expect(badSeats.status).toBe(400);

      const badDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Date',
          venue: 'Arena',
          category: 'sports',
          dateTime: 'not-a-date',
          ticketPrice: 25,
          seatsAvailable: 10,
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'CON-1',
          name: 'Midnight Jazz Gala',
          venue: 'Symphony Hall',
          category: 'concert',
          dateTime: futureIso(3),
          ticketPrice: 65,
          seatsAvailable: 120,
        },
        {
          eventCode: 'SPO-1',
          name: 'City Derby Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(10),
          ticketPrice: 120,
          seatsAvailable: 500,
        },
        {
          eventCode: 'THE-1',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(20),
          ticketPrice: 45,
          seatsAvailable: 60,
        },
        {
          eventCode: 'PAST-1',
          name: 'Retro Concert',
          venue: 'Old Club',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 50,
        },
      ];

      for (const ev of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('lists only upcoming events ordered chronologically', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-1',
        'SPO-1',
        'THE-1',
      ]);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=Jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CON-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SPO-1');

      const byCategory = await request(app)
        .get('/api/events/search?category=theatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('THE-1');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('CON-1');

      const byDate = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureIso(5))}&endDate=${encodeURIComponent(futureIso(15))}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].eventCode).toBe('SPO-1');
    });
  });

  describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
    let eventId: number;
    let secondEventId: number;

    beforeEach(async () => {
      const res1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Name',
          venue: 'Hall A',
          category: 'conference',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100,
        });
      eventId = res1.body.event.id;

      const res2 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'concert',
          dateTime: futureIso(8),
          ticketPrice: 90,
          seatsAvailable: 200,
        });
      secondEventId = res2.body.event.id;
    });

    it('updates event details when requested by admin', async () => {
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Summit',
          ticketPrice: 99,
        });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('Updated Summit');
      expect(res.body.event.ticketPrice).toBe(99);
      expect(res.body.event.eventCode).toBe('UPD-1');
    });

    it('rejects updating event code to an already existing code with 409', async () => {
      const res = await request(app)
        .put(`/api/events/${secondEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-1' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('deletes an event and returns 404 for subsequent updates/deletes', async () => {
      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const missingRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingRes.status).toBe(404);
    });
  });
});
