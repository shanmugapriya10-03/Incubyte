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

describe('Bookings API (/api/events/:id/* & /api/bookings/*)', () => {
  let tmpDir: string;
  let db: DatabaseConnection;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-bookings-'));
    db = await initializeDatabase(path.join(tmpDir, 'test.db'));
    app = createApp(db);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventhub.com',
      password: 'Admin@123',
    });
    adminToken = adminLogin.body.token;

    const aliceReg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    aliceToken = aliceReg.body.token;

    const bobReg = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    bobToken = bobReg.body.token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-01',
        name: 'Symphony Gala',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 75.5,
        seatsAvailable: 10,
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-01',
        name: 'Yesterday Show',
        venue: 'Old Club',
        category: 'theatre',
        dateTime: pastIso(1),
        ticketPrice: 40,
        seatsAvailable: 20,
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed booking, and decrements seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 226.5,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeTypeOf('string');
      expect(res.body.event.seatsAvailable).toBe(7);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(7);
    });

    it('rejects non-whole, zero, negative, or excessive ticket counts without changing seats', async () => {
      for (const invalidTickets of [0, -2, 1.5, '2', null, 11]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking an event whose dateTime has already passed', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already passed|past event/i);
    });

    it('preserves historical totalPrice even if admin later updates event ticketPrice', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      expect(bookRes.body.booking.totalPrice).toBe(151);

      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(151);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add whole seats to an event', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('forbids non-admin users from adding seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(403);
    });

    it('rejects invalid seat quantities (<= 0 or non-integer)', async () => {
      for (const badSeats of [0, -10, 2.5, '50']) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });

        expect(res.status).toBe(400);
      }
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    let aliceBookingId: number;

    beforeEach(async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      aliceBookingId = bookRes.body.booking.id;
    });

    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 2 });

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(1);
      expect(aliceBookings.body.bookings[0]).toMatchObject({
        id: aliceBookingId,
        tickets: 4,
        status: 'confirmed',
        eventCode: 'BOOK-01',
        eventName: 'Symphony Gala',
      });
    });

    it('cancels a booking, restores seats, and rejects double cancellation', async () => {
      const cancelRes = await request(app)
        .post(`/api/bookings/${aliceBookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${aliceBookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids another user (including admin) from cancelling someone else booking', async () => {
      const bobAttempt = await request(app)
        .post(`/api/bookings/${aliceBookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .post(`/api/bookings/${aliceBookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminAttempt.status).toBe(403);
    });

    it('rejects cancellation after the event has already started', async () => {
      // Simulate time passing by moving the event dateTime to the past
      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastIso(1) });

      const res = await request(app)
        .post(`/api/bookings/${aliceBookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started|past/i);
    });
  });
});
