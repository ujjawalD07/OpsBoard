import { createApp } from './app.js';
import { config } from './config/env.js';
import { checkDbConnection, pool } from './config/db.js';
import { runMigrations } from './migrations/migrate.js';

const startServer = async () => {
  console.log(`[OpsBoard] Initializing server in ${config.nodeEnv} mode...`);

  // Verify PostgreSQL connection
  const isDbConnected = await checkDbConnection();
  if (!isDbConnected) {
    console.warn('[OpsBoard] Warning: PostgreSQL is not reachable at startup. Ensure Docker or PostgreSQL is running.');
  } else {
    console.log('[OpsBoard] Database connection established.');
    try {
      await runMigrations();
    } catch (migrationErr) {
      console.error('[OpsBoard] Migration warning:', migrationErr);
    }
  }

  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`[OpsBoard API] Server listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[OpsBoard] Received ${signal}. Gracefully shutting down...`);
    server.close(() => {
      console.log('[OpsBoard] HTTP server closed.');
    });
    await pool.end();
    console.log('[OpsBoard] Database connection pool drained.');
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer().catch((err) => {
  console.error('[OpsBoard] Fatal error starting server:', err);
  process.exit(1);
});

