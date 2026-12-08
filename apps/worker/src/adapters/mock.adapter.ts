import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

export class MockSocialAdapter implements SocialPublisherAdapter {
  constructor(private platform: string) {}

  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.caption) throw new Error('Caption is required');
    if (!post.mediaUrls.length) throw new Error('At least one media URL is required');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    console.log(`[MOCK ${this.platform}] Publishing to ${account.accountName}: "${post.caption.slice(0, 50)}..."`);
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1500));

    // 10% chance of failure for realism
    if (Math.random() < 0.1) {
      throw new Error(`[MOCK] ${this.platform} rate limit exceeded — simulated failure`);
    }

    const platformPostId = `mock_${this.platform.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    console.log(`[MOCK ${this.platform}] Published: ${platformPostId}`);
    return { platformPostId };
  }

  async refreshAccessToken(refreshToken: string): Promise<TokenPair> {
    console.log(`[MOCK ${this.platform}] Refreshing token...`);
    return {
      accessToken: `mock_access_${Date.now()}`,
      refreshToken: `mock_refresh_${Date.now()}`,
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
    };
  }
}
