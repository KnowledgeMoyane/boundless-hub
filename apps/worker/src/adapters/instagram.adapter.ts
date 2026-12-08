import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

export class InstagramAdapter implements SocialPublisherAdapter {
  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.mediaUrls.length) throw new Error('Instagram requires at least one media file');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    // TODO: Implement Instagram Business Content Publishing API
    // Step 1: POST /{ig-user-id}/media (create container)
    // Step 2: POST /{ig-user-id}/media_publish (publish container)
    throw new Error('Instagram adapter not yet implemented — enable ENABLE_MOCK_SOCIAL_APIS=true for testing');
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenPair> {
    // TODO: Implement long-lived token refresh via Instagram Graph API
    throw new Error('Instagram token refresh not yet implemented');
  }
}
