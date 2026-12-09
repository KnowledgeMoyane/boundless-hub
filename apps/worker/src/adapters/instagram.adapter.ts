import type { SocialPublisherAdapter, SocialPostPayload, DecryptedSocialAccount, TokenPair } from './types';

const GRAPH_URL = 'https://graph.facebook.com/v21.0';

// Instagram Content Publishing API has a delay between container creation and publish readiness
const CONTAINER_POLL_INTERVAL = 3000; // 3 seconds
const CONTAINER_POLL_MAX_ATTEMPTS = 20; // up to 60 seconds

export class InstagramAdapter implements SocialPublisherAdapter {
  async validatePayload(post: SocialPostPayload): Promise<void> {
    if (!post.mediaUrls.length) throw new Error('Instagram requires at least one media file');
  }

  async publish(account: DecryptedSocialAccount, post: SocialPostPayload): Promise<{ platformPostId: string }> {
    const igUserId = account.platformUserId;
    const token = account.accessToken;

    if (post.mediaUrls.length === 1) {
      return this.publishSingleMedia(igUserId, token, post.caption, post.mediaUrls[0]);
    }

    return this.publishCarousel(igUserId, token, post.caption, post.mediaUrls);
  }

  private async publishSingleMedia(
    igUserId: string, token: string, caption: string, mediaUrl: string,
  ): Promise<{ platformPostId: string }> {
    const isVideo = /\.(mp4|mov|avi|wmv)$/i.test(mediaUrl);

    // Step 1: Create media container
    const containerBody: Record<string, string> = {
      caption,
      access_token: token,
    };

    if (isVideo) {
      containerBody.media_type = 'VIDEO';
      containerBody.video_url = mediaUrl;
    } else {
      containerBody.image_url = mediaUrl;
    }

    const containerRes = await fetch(`${GRAPH_URL}/${igUserId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(containerBody),
    });

    const containerData = await containerRes.json() as any;
    if (containerData.error) throw new Error(`Instagram container error: ${containerData.error.message}`);
    const containerId: string = containerData.id;

    // Step 2: Wait for container to be ready (especially important for video)
    if (isVideo) {
      await this.waitForContainer(containerId, token);
    }

    // Step 3: Publish the container
    return this.publishContainer(igUserId, token, containerId);
  }

  private async publishCarousel(
    igUserId: string, token: string, caption: string, mediaUrls: string[],
  ): Promise<{ platformPostId: string }> {
    // Step 1: Create individual item containers (no caption on children)
    const childIds = await Promise.all(
      mediaUrls.map(async (url) => {
        const isVideo = /\.(mp4|mov|avi|wmv)$/i.test(url);
        const body: Record<string, string> = {
          is_carousel_item: 'true',
          access_token: token,
        };

        if (isVideo) {
          body.media_type = 'VIDEO';
          body.video_url = url;
        } else {
          body.image_url = url;
        }

        const res = await fetch(`${GRAPH_URL}/${igUserId}/media`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        const data = await res.json() as any;
        if (data.error) throw new Error(`Instagram carousel item error: ${data.error.message}`);

        // Wait for video containers
        if (isVideo) {
          await this.waitForContainer(data.id, token);
        }

        return data.id as string;
      }),
    );

    // Step 2: Create carousel container
    const carouselRes = await fetch(`${GRAPH_URL}/${igUserId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        media_type: 'CAROUSEL',
        caption,
        children: childIds.join(','),
        access_token: token,
      }),
    });

    const carouselData = await carouselRes.json() as any;
    if (carouselData.error) throw new Error(`Instagram carousel error: ${carouselData.error.message}`);

    // Step 3: Publish the carousel container
    return this.publishContainer(igUserId, token, carouselData.id);
  }

  private async publishContainer(igUserId: string, token: string, containerId: string): Promise<{ platformPostId: string }> {
    const res = await fetch(`${GRAPH_URL}/${igUserId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: containerId, access_token: token }),
    });

    const data = await res.json() as any;
    if (data.error) throw new Error(`Instagram publish error: ${data.error.message}`);
    return { platformPostId: data.id };
  }

  private async waitForContainer(containerId: string, token: string): Promise<void> {
    for (let i = 0; i < CONTAINER_POLL_MAX_ATTEMPTS; i++) {
      const res = await fetch(`${GRAPH_URL}/${containerId}?fields=status_code&access_token=${token}`);
      const data = await res.json() as any;

      if (data.status_code === 'FINISHED') return;
      if (data.status_code === 'ERROR') throw new Error(`Instagram container processing failed: ${data.status || 'unknown'}`);

      await new Promise((r) => setTimeout(r, CONTAINER_POLL_INTERVAL));
    }
    throw new Error('Instagram container processing timed out');
  }

  async refreshAccessToken(_refreshToken: string): Promise<TokenPair> {
    // Instagram tokens obtained via Page tokens don't expire separately.
    throw new Error('Instagram tokens (via Page token) do not expire — no refresh needed');
  }
}
