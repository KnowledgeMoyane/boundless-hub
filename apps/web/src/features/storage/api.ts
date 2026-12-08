import { apiClient } from '@/shared/api-client';

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  iconLink?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  isFolder: boolean;
}

export const storageApi = {
  listFiles: (folderId?: string) =>
    apiClient.get<DriveFile[]>('/storage/files', { params: folderId ? { folderId } : {} }).then((r) => r.data),

  createFolder: (name: string, parentId?: string) =>
    apiClient.post('/storage/folders', { name, parentId }).then((r) => r.data),

  uploadFile: (file: File, folderId?: string) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post('/storage/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: folderId ? { folderId } : {},
    }).then((r) => r.data);
  },

  downloadFile: (id: string) =>
    apiClient.get(`/storage/files/${id}/download`, { responseType: 'blob' }).then((r) => {
      const disposition = r.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?(.+?)"?$/);
      const name = match ? decodeURIComponent(match[1]) : 'download';
      return { blob: r.data as Blob, name };
    }),

  getPreviewBlob: (id: string) =>
    apiClient.get(`/storage/files/${id}/preview`, { responseType: 'blob' }).then((r) => r.data as Blob),

  renameFile: (id: string, name: string) =>
    apiClient.patch(`/storage/files/${id}`, { name }).then((r) => r.data),

  deleteFile: (id: string) =>
    apiClient.delete(`/storage/files/${id}`),
};
