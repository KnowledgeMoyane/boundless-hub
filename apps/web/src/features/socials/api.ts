import { apiClient } from '@/shared/api-client';

export interface SocialAccount {
  id: string;
  platform: string;
  accountName: string;
  tokenExpiresAt?: string;
  createdAt: string;
}

export interface SocialPostTarget {
  id: string;
  platform: string;
  status: string;
  platformPostId?: string;
  errorMessage?: string;
  attempts: number;
  publishedAt?: string;
  account?: SocialAccount;
}

export interface SocialPost {
  id: string;
  caption: string;
  mediaUrls: string[];
  status: string;
  scheduledAt?: string;
  createdAt: string;
  createdBy?: { name: string; surname: string };
  targets: SocialPostTarget[];
}

export const socialsApi = {
  listPosts: () => apiClient.get<SocialPost[]>('/socials/posts').then((r) => r.data),
  getPost: (id: string) => apiClient.get<SocialPost>(`/socials/posts/${id}`).then((r) => r.data),
  createPost: (data: any) => apiClient.post<SocialPost>('/socials/posts', data).then((r) => r.data),
  deletePost: (id: string) => apiClient.delete(`/socials/posts/${id}`),
  listAccounts: () => apiClient.get<SocialAccount[]>('/socials/accounts').then((r) => r.data),
  presignMedia: (data: { fileName: string; contentType: string }) =>
    apiClient.post<{ uploadUrl: string; fileKey: string }>('/socials/media/presign', data).then((r) => r.data),
};
