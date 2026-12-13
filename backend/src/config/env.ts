import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 5000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-eventhub-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'events.db'),
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@eventhub.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123',
  adminName: process.env.ADMIN_NAME ?? 'System Admin',
};
