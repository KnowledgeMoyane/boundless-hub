import { readFileSync } from 'fs';
import { basename } from 'path';
import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

const GRAPH_URL = 'https://graph.facebook.com/v21.0';

export class FacebookAdapter implements SocialPublisherAdapter {
  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.caption) throw new Error('Caption is required for Facebook');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    const pageId = account.platformUserId;
    const token = account.accessToken;

    if (post.mediaUrls.length > 0) {
      if (post.mediaUrls.length === 1) {
        return this.publishSinglePhoto(pageId, token, post.caption, post.mediaUrls[0]);
      }
      return this.publishMultiPhoto(pageId, token, post.caption, post.mediaUrls);
    }

    return this.publishTextPost(pageId, token, post.caption);
  }

  private async publishTextPost(pageId: string, token: string, message: string): Promise<{ platformPostId: string }> {
    const res = await fetch(`${GRAPH_URL}/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, access_token: token }),
    });

    const data = await res.json() as any;
    if (data.error) throw new Error(`Facebook API error: ${data.error.message}`);
    return { platformPostId: data.id };
  }

  private async publishSinglePhoto(
    pageId: string, token: string, caption: string, filePath: string,
  ): Promise<{ platformPostId: string }> {
    const form = this.buildPhotoForm(filePath, token, caption);

    const res = await fetch(`${GRAPH_URL}/${pageId}/photos`, {
      method: 'POST',
      body: form,
    });

    const data = await res.json() as any;
    if (data.error) throw new Error(`Facebook API error: ${data.error.message}`);
    return { platformPostId: data.post_id || data.id };
  }

  private async publishMultiPhoto(
    pageId: string, token: string, caption: string, filePaths: string[],
  ): Promise<{ platformPostId: string }> {
    // Step 1: Upload each photo as unpublished
    const photoIds = await Promise.all(
      filePaths.map(async (filePath) => {
        const form = this.buildPhotoForm(filePath, token);
        form.append('published', 'false');

        const res = await fetch(`${GRAPH_URL}/${pageId}/photos`, {
          method: 'POST',
          body: form,
        });
        const data = await res.json() as any;
        if (data.error) throw new Error(`Facebook photo upload error: ${data.error.message}`);
        return data.id;
      }),
    );

    // Step 2: Create a feed post referencing all uploaded photos
    const params = new URLSearchParams({ message: caption, access_token: token });
    photoIds.forEach((id, i) => {
      params.append(`attached_media[${i}]`, JSON.stringify({ media_fbid: id }));
    });

    const res = await fetch(`${GRAPH_URL}/${pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await res.json() as any;
    if (data.error) throw new Error(`Facebook multi-photo post error: ${data.error.message}`);
    return { platformPostId: data.id };
  }

  private buildPhotoForm(filePath: string, token: string, message?: string): FormData {
    const fileBuffer = readFileSync(filePath);
    const fileName = basename(filePath);
    const blob = new Blob([fileBuffer]);
    const form = new FormData();
    form.append('source', blob, fileName);
    form.append('access_token', token);
    if (message) form.append('message', message);
    return form;
  }

  async refreshAccessToken(_refreshToken: string): Promise<TokenPair> {
    throw new Error('Facebook Page tokens do not expire — no refresh needed');
  }
}
