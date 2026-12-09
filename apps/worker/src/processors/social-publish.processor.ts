import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { unlinkSync } from 'fs';
import { PrismaClient } from '@prisma/client';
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
  const prisma = new PrismaClient();

  const worker = new Worker<SocialPublishJobData>(
    'social-publish',
    async (job: Job<SocialPublishJobData>) => {
      const { platform, caption, mediaUrls, accessToken, platformUserId, accountName, targetId } = job.data;

      console.log(`[Social Publish] Processing target ${targetId} for ${platform}`);

      const adapter = await getAdapter(platform);

      await adapter.validatePayload({ caption, mediaUrls });

      const result = await adapter.publish(
        { platform, accessToken, platformUserId, accountName },
        { caption, mediaUrls },
      );

      console.log(`[Social Publish] Target ${targetId} published: ${result.platformPostId}`);

      // Update target status to PUBLISHED
      await prisma.socialPostTarget.update({
        where: { id: targetId },
        data: {
          status: 'PUBLISHED',
          platformPostId: result.platformPostId,
          publishedAt: new Date(),
          attempts: job.attemptsMade + 1,
        },
      });

      // Check if all targets for this post are done — update post status
      const target = await prisma.socialPostTarget.findUnique({
        where: { id: targetId },
        select: { postId: true },
      });

      if (target) {
        const siblings = await prisma.socialPostTarget.findMany({
          where: { postId: target.postId },
          select: { status: true },
        });

        const allDone = siblings.every((s) => s.status === 'PUBLISHED' || s.status === 'FAILED');
        const allPublished = siblings.every((s) => s.status === 'PUBLISHED');

        if (allDone) {
          await prisma.socialPost.update({
            where: { id: target.postId },
            data: { status: allPublished ? 'PUBLISHED' : 'PARTIAL' },
          });

          // Clean up local media files — they've been uploaded to the platform
          for (const filePath of mediaUrls) {
            try { unlinkSync(filePath); } catch { /* already deleted or missing */ }
          }
        }
      }

      return { platformPostId: result.platformPostId, targetId };
    },
    {
      connection,
      concurrency: 3,
      limiter: { max: 10, duration: 60000 },
    },
  );

  worker.on('completed', (job) => {
    console.log(`[Social Publish] Job ${job.id} completed`);
  });

  worker.on('failed', async (job, err) => {
    console.error(`[Social Publish] Job ${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message);

    // If this was the final attempt, mark the target as FAILED
    if (job && job.attemptsMade >= (job.opts.attempts || 3)) {
      try {
        const { targetId } = job.data;
        await prisma.socialPostTarget.update({
          where: { id: targetId },
          data: {
            status: 'FAILED',
            errorMessage: err.message,
            attempts: job.attemptsMade,
          },
        });

        // Check if all siblings are done
        const target = await prisma.socialPostTarget.findUnique({
          where: { id: targetId },
          select: { postId: true },
        });

        if (target) {
          const siblings = await prisma.socialPostTarget.findMany({
            where: { postId: target.postId },
            select: { status: true },
          });

          const allDone = siblings.every((s) => s.status === 'PUBLISHED' || s.status === 'FAILED');
          if (allDone) {
            const allFailed = siblings.every((s) => s.status === 'FAILED');
            await prisma.socialPost.update({
              where: { id: target.postId },
              data: { status: allFailed ? 'FAILED' : 'PARTIAL' },
            });

            // Clean up local media files
            for (const filePath of job.data.mediaUrls) {
              try { unlinkSync(filePath); } catch { /* already deleted */ }
            }
          }
        }
      } catch (dbErr) {
        console.error(`[Social Publish] Failed to update target status:`, dbErr);
      }
    }
  });

  return worker;
}
