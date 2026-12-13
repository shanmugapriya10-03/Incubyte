import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { initializeDatabase, type DatabaseConnection } from '../src/config/database.js';

describe('Auth API (/api/auth)', () => {
  let tmpDir: string;
  let dbPath: string;
  let db: DatabaseConnection;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-auth-'));
    dbPath = path.join(tmpDir, 'test.db');
    db = await initializeDatabase(dbPath);
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without password hash', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('normalizes email to lowercase and rejects duplicate email registration', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid input (missing fields, invalid email, short password)', async () => {
      const missingRes = await request(app).post('/api/auth/register').send({
        email: 'bob@example.com',
      });
      expect(missingRes.status).toBe(400);

      const badEmailRes = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'Password123!',
      });
      expect(badEmailRes.status).toBe(400);

      const shortPwdRes = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123',
      });
      expect(shortPwdRes.status).toBe(400);
    });

    it('assigns standard user role even if admin role is passed in payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123!',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });
    });

    it('logs in an existing user with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
    });

    it('logs in the seeded admin account', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'admin@eventhub.com',
        password: 'Admin@123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user.role).toBe('admin');
    });

    it('rejects invalid password or non-existent user', async () => {
      const wrongPwd = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword',
      });
      expect(wrongPwd.status).toBe(401);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing login credentials with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('Protected route authentication', () => {
    it('rejects unauthenticated requests to protected endpoints', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });

    it('returns authenticated user profile for valid JWT', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@eventhub.com',
        password: 'Admin@123',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('admin@eventhub.com');
      expect(res.body.user.role).toBe('admin');
    });
  });
});
