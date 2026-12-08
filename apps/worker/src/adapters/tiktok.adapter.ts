import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

export class TikTokAdapter implements SocialPublisherAdapter {
  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.mediaUrls.length) throw new Error('TikTok requires at least one video');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    // TODO: Implement TikTok Content Posting API v2
    // Step 1: POST /v2/post/publish/inbox/video/init
    // Step 2: Upload video chunks
    // Step 3: POST /v2/post/publish/
    throw new Error('TikTok adapter not yet implemented — enable ENABLE_MOCK_SOCIAL_APIS=true for testing');
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenPair> {
    // TODO: Implement TikTok OAuth token refresh
    throw new Error('TikTok token refresh not yet implemented');
  }
}
