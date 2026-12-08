export interface SocialPostPayload {
  caption: string;
  mediaUrls: string[];
}

export interface DecryptedSocialAccount {
  platform: string;
  platformUserId: string;
  accountName: string;
  accessToken: string;
  refreshToken?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface SocialPublisherAdapter {
  validatePayload(post: SocialPostPayload): Promise<void>;
  publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }>;
  refreshAccessToken(refreshToken: string): Promise<TokenPair>;
}
