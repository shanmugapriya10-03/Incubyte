import { initializeDatabase } from './config/database.js';
import { seedSampleEvents } from './config/seed.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function startServer(): Promise<void> {
  const db = await initializeDatabase(env.dbPath);
  seedSampleEvents(db);
  const app = createApp(db);

  app.listen(env.port, () => {
    console.log(`EventHub API running at http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
