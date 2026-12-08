import { apiClient } from '@/shared/api-client';

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  surname: string;
  role: 'ADMIN' | 'STAFF';
  modules: string[];
  active: boolean;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  priority: 'URGENT' | 'SYSTEM' | 'GENERAL';
  createdById: string;
  createdBy: { name: string; surname: string };
  createdAt: string;
}

export interface SocialSettings {
  META_APP_ID: string;
  META_APP_SECRET: string;
  TIKTOK_CLIENT_KEY: string;
  TIKTOK_CLIENT_SECRET: string;
  ENABLE_MOCK_SOCIAL_APIS: string;
}

export interface StorageSettings {
  GDRIVE_CLIENT_EMAIL: string;
  GDRIVE_PRIVATE_KEY: string;
  GDRIVE_ROOT_FOLDER_ID: string;
}

export const adminApi = {
  // Users
  listUsers: () => apiClient.get<StaffUser[]>('/users').then((r) => r.data),
  createUser: (data: any) => apiClient.post<StaffUser>('/users', data).then((r) => r.data),
  updateUser: (id: string, data: any) => apiClient.patch<StaffUser>(`/users/${id}`, data).then((r) => r.data),
  deleteUser: (id: string) => apiClient.delete(`/users/${id}`),

  // Notifications
  listNotifications: (limit = 20) => apiClient.get<Notification[]>(`/notifications?limit=${limit}`).then((r) => r.data),
  createNotification: (data: any) => apiClient.post<Notification>('/notifications', data).then((r) => r.data),
  deleteNotification: (id: string) => apiClient.delete(`/notifications/${id}`),

  // Settings
  getSocialSettings: () => apiClient.get<SocialSettings>('/settings/socials').then((r) => r.data),
  updateSocialSettings: (data: Partial<SocialSettings>) => apiClient.patch('/settings/socials', data).then((r) => r.data),

  // Storage settings
  getStorageSettings: () => apiClient.get<StorageSettings>('/settings/storage').then((r) => r.data),
  updateStorageSettings: (data: Partial<StorageSettings>) => apiClient.patch('/settings/storage', data).then((r) => r.data),
};
