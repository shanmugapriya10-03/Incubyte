import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { initializeDatabase, type DatabaseConnection } from '../src/config/database.js';
import { seedSampleEvents } from '../src/config/seed.js';

describe('Health, Seeding & Edge Cases', () => {
  let tmpDir: string;
  let db: DatabaseConnection;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-edge-'));
    db = await initializeDatabase(path.join(tmpDir, 'test.db'));
    app = createApp(db);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventhub.com',
      password: 'Admin@123',
    });
    adminToken = adminLogin.body.token;
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('responds with status ok on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('seeds sample events idempotently only when events table is empty', async () => {
    seedSampleEvents(db);
    seedSampleEvents(db);

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(6);
  });

  it('returns 400 for invalid IDs and 404 for non-existent resources', async () => {
    const badEventId = await request(app)
      .post('/api/events/abc/book')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tickets: 1 });
    expect(badEventId.status).toBe(400);

    const missingEvent = await request(app)
      .post('/api/events/9999/book')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tickets: 1 });
    expect(missingEvent.status).toBe(404);

    const missingSeatsEvent = await request(app)
      .post('/api/events/9999/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(missingSeatsEvent.status).toBe(404);

    const missingBooking = await request(app)
      .post('/api/bookings/9999/cancel')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingBooking.status).toBe(404);
  });
});
