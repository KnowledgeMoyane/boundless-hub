import type { SocialPublisherAdapter } from './types';
import { MockSocialAdapter } from './mock.adapter';
import { FacebookAdapter } from './facebook.adapter';
import { InstagramAdapter } from './instagram.adapter';
import { TikTokAdapter } from './tiktok.adapter';

const useMock = process.env.ENABLE_MOCK_SOCIAL_APIS === 'true';

export function getAdapter(platform: string): SocialPublisherAdapter {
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
