import IORedis from 'ioredis';
import { createSocialPublishWorker } from './processors/social-publish.processor';
import { createEmailWorker } from './processors/email.processor';
import { createTokenRefreshWorker } from './processors/token-refresh.processor';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

console.log('[Worker] Starting BullMQ worker service...');

const socialWorker = createSocialPublishWorker(connection);
const emailWorker = createEmailWorker(connection);
const tokenWorker = createTokenRefreshWorker(connection);

console.log('[Worker] All processors registered:');
console.log('  - social-publish (concurrency: 3)');
console.log('  - email (concurrency: 5)');
console.log('  - token-refresh (concurrency: 2)');

const shutdown = async () => {
  console.log('[Worker] Shutting down...');
  await Promise.all([socialWorker.close(), emailWorker.close(), tokenWorker.close()]);
  await connection.quit();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
