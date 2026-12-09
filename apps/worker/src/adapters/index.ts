import { PrismaClient } from '@prisma/client';
import type { SocialPublisherAdapter } from './types';
import { MockSocialAdapter } from './mock.adapter';
import { FacebookAdapter } from './facebook.adapter';
import { InstagramAdapter } from './instagram.adapter';
import { TikTokAdapter } from './tiktok.adapter';

const prisma = new PrismaClient();

// Cache the mock flag for 60s to avoid hitting DB on every job
let cachedMockFlag: { value: boolean; expiresAt: number } | null = null;

async function isMockEnabled(): Promise<boolean> {
  if (cachedMockFlag && Date.now() < cachedMockFlag.expiresAt) {
    return cachedMockFlag.value;
  }

  const setting = await prisma.systemSetting.findUnique({
    where: { key: 'ENABLE_MOCK_SOCIAL_APIS' },
  }).catch(() => null);

  // DB setting takes priority, then fall back to env var
  const value = setting?.value
    ? setting.value === 'true'
    : process.env.ENABLE_MOCK_SOCIAL_APIS === 'true';

  cachedMockFlag = { value, expiresAt: Date.now() + 60_000 };
  return value;
}

export async function getAdapter(platform: string): Promise<SocialPublisherAdapter> {
  const useMock = await isMockEnabled();
  if (useMock) return new MockSocialAdapter(platform);

  switch (platform) {
    case 'FACEBOOK':
      return new FacebookAdapter();
    case 'INSTAGRAM':
      return new InstagramAdapter();
    case 'TIKTOK':
      return new TikTokAdapter();
    default:
      throw new Error(`Unknown platform: ${platform}`);
  }
}

export type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';
