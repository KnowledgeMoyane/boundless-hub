import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { drive as googleDrive, type drive_v3 } from '@googleapis/drive';
import { JWT } from 'google-auth-library';
import { Readable } from 'stream';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class GoogleDriveService {
  private readonly logger = new Logger(GoogleDriveService.name);

  constructor(private prisma: PrismaService) {}

  private async getDriveClient(): Promise<drive_v3.Drive> {
    const credentials = await this.getCredentials();
    if (!credentials.clientEmail || !credentials.privateKey) {
      throw new BadRequestException(
        'Google Drive is not configured. Add a service account in Settings.',
      );
    }

    const auth = new JWT({
      email: credentials.clientEmail,
      key: credentials.privateKey.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/drive'],
    });

    return googleDrive({ version: 'v3', auth });
  }

  private async getCredentials() {
    const keys = [
      'GDRIVE_CLIENT_EMAIL',
      'GDRIVE_PRIVATE_KEY',
      'GDRIVE_ROOT_FOLDER_ID',
    ];
    const settings = await this.prisma.systemSetting.findMany({
      where: { key: { in: keys } },
    });

    const get = (k: string) => settings.find((s) => s.key === k)?.value || '';
    return {
      clientEmail: get('GDRIVE_CLIENT_EMAIL'),
      privateKey: get('GDRIVE_PRIVATE_KEY'),
      rootFolderId: get('GDRIVE_ROOT_FOLDER_ID'),
    };
  }

  async listFiles(folderId?: string): Promise<any[]> {
    const drive = await this.getDriveClient();
    const credentials = await this.getCredentials();
    const parentId = folderId || credentials.rootFolderId || 'root';

    try {
      const res = await drive.files.list({
        q: `'${parentId}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType, size, modifiedTime, iconLink, thumbnailLink, webViewLink, parents)',
        orderBy: 'folder,name',
        pageSize: 100,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      });

      return (res.data.files || []).map((f) => ({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        size: f.size ? parseInt(f.size, 10) : 0,
        modifiedTime: f.modifiedTime,
        iconLink: f.iconLink,
        thumbnailLink: f.thumbnailLink,
        webViewLink: f.webViewLink,
        isFolder: f.mimeType === 'application/vnd.google-apps.folder',
      }));
    } catch (error: any) {
      this.logger.error('Google Drive listFiles failed', error?.message || error);
      throw new InternalServerErrorException(
        `Google Drive error: ${error?.message || 'Unknown error'}`,
      );
    }
  }

  async createFolder(name: string, parentId?: string): Promise<any> {
    const drive = await this.getDriveClient();
    const credentials = await this.getCredentials();

    const res = await drive.files.create({
      requestBody: {
        name,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId || credentials.rootFolderId || 'root'],
      },
      fields: 'id, name, mimeType, webViewLink',
      supportsAllDrives: true,
    });

    return res.data;
  }

  async uploadFile(
    fileName: string,
    mimeType: string,
    buffer: Buffer,
    parentId?: string,
  ): Promise<any> {
    const drive = await this.getDriveClient();
    const credentials = await this.getCredentials();

    try {
      const parent = parentId || credentials.rootFolderId || 'root';
      const res = await drive.files.create({
        requestBody: {
          name: fileName,
          parents: [parent],
        },
        media: {
          mimeType,
          body: Readable.from(buffer),
        },
        fields: 'id, name, mimeType, size, webViewLink, thumbnailLink',
        supportsAllDrives: true,
      });

      return res.data;
    } catch (error: any) {
      this.logger.error('Google Drive upload failed', error?.message || error);
      throw new InternalServerErrorException(
        `Upload failed: ${error?.message || 'Unknown error'}`,
      );
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    const drive = await this.getDriveClient();
    await drive.files.delete({ fileId, supportsAllDrives: true });
  }

  async downloadFile(fileId: string): Promise<{ stream: Readable; name: string; mimeType: string }> {
    const drive = await this.getDriveClient();

    try {
      const meta = await drive.files.get({
        fileId,
        fields: 'id, name, mimeType',
        supportsAllDrives: true,
      });

      const googleDocTypes: Record<string, string> = {
        'application/vnd.google-apps.document': 'application/pdf',
        'application/vnd.google-apps.spreadsheet': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.google-apps.presentation': 'application/pdf',
      };

      const fileMimeType = meta.data.mimeType || '';
      const exportType = googleDocTypes[fileMimeType];

      if (exportType) {
        const res = await drive.files.export(
          { fileId, mimeType: exportType },
          { responseType: 'stream' },
        );
        const ext = exportType.includes('spreadsheet') ? '.xlsx' : '.pdf';
        return {
          stream: res.data as unknown as Readable,
          name: (meta.data.name || 'file') + ext,
          mimeType: exportType,
        };
      }

      const res = await drive.files.get(
        { fileId, alt: 'media', supportsAllDrives: true },
        { responseType: 'stream' },
      );

      return {
        stream: res.data as unknown as Readable,
        name: meta.data.name || 'file',
        mimeType: fileMimeType || 'application/octet-stream',
      };
    } catch (error: any) {
      this.logger.error('Google Drive download failed', error?.message || error);
      throw new InternalServerErrorException(
        `Download failed: ${error?.message || 'Unknown error'}`,
      );
    }
  }

  async makePublic(fileId: string): Promise<void> {
    const drive = await this.getDriveClient();
    await drive.permissions.create({
      fileId,
      supportsAllDrives: true,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });
  }

  async renameFile(fileId: string, newName: string): Promise<any> {
    const drive = await this.getDriveClient();
    const res = await drive.files.update({
      fileId,
      requestBody: { name: newName },
      fields: 'id, name, mimeType',
      supportsAllDrives: true,
    });
    return res.data;
  }
}
