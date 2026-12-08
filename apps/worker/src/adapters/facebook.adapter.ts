import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

export class FacebookAdapter implements SocialPublisherAdapter {
  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.caption) throw new Error('Caption is required for Facebook');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    // TODO: Implement Meta Graph API page post
    // POST /{page-id}/photos or /{page-id}/videos
    throw new Error('Facebook adapter not yet implemented — enable ENABLE_MOCK_SOCIAL_APIS=true for testing');
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenPair> {
    // TODO: Implement token exchange via Meta Graph API
    throw new Error('Facebook token refresh not yet implemented');
  }
}
