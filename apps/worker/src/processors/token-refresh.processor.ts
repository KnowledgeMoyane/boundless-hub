import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { getAdapter } from '../adapters';

export interface TokenRefreshJobData {
  accountId: string;
  platform: string;
  refreshToken: string;
}

export function createTokenRefreshWorker(connection: IORedis) {
  const worker = new Worker<TokenRefreshJobData>(
    'token-refresh',
    async (job: Job<TokenRefreshJobData>) => {
      const { accountId, platform, refreshToken } = job.data;
      console.log(`[Token Refresh] Refreshing ${platform} token for account ${accountId}`);

      const adapter = await getAdapter(platform);
      const tokens = await adapter.refreshAccessToken(refreshToken);

      console.log(`[Token Refresh] Account ${accountId} refreshed, expires: ${tokens.expiresAt}`);

      // The API should update the account tokens via a callback or the worker can directly update DB
      return { accountId, ...tokens };
    },
    { connection, concurrency: 2 },
  );

  worker.on('failed', (job, err) => {
    console.error(`[Token Refresh] Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
