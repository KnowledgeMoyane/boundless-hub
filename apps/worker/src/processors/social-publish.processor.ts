import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { getAdapter } from '../adapters';

export interface SocialPublishJobData {
  targetId: string;
  platform: string;
  caption: string;
  mediaUrls: string[];
  accountId: string;
  accessToken: string;
  platformUserId: string;
  accountName: string;
}

export function createSocialPublishWorker(connection: IORedis) {
  const worker = new Worker<SocialPublishJobData>(
    'social-publish',
    async (job: Job<SocialPublishJobData>) => {
      const { platform, caption, mediaUrls, accessToken, platformUserId, accountName, targetId } = job.data;

      console.log(`[Social Publish] Processing target ${targetId} for ${platform}`);

      const adapter = getAdapter(platform);

      await adapter.validatePayload({ caption, mediaUrls });

      const result = await adapter.publish(
        { platform, accessToken, platformUserId, accountName },
        { caption, mediaUrls },
      );

      console.log(`[Social Publish] Target ${targetId} published: ${result.platformPostId}`);

      // The API should update the target status via a completion callback or polling
      return { platformPostId: result.platformPostId, targetId };
    },
    {
      connection,
      concurrency: 3,
      limiter: { max: 10, duration: 60000 }, // 10 jobs per minute
    },
  );

  worker.on('completed', (job) => {
    console.log(`[Social Publish] Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Social Publish] Job ${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message);
  });

  return worker;
}
