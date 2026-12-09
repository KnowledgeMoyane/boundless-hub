import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';

const SOCIAL_SETTINGS_KEYS = [
  'META_APP_ID',
  'META_APP_SECRET',
  'TIKTOK_CLIENT_KEY',
  'TIKTOK_CLIENT_SECRET',
  'ENABLE_MOCK_SOCIAL_APIS',
] as const;

const STORAGE_SETTINGS_KEYS = [
  'GDRIVE_CLIENT_EMAIL',
  'GDRIVE_PRIVATE_KEY',
  'GDRIVE_ROOT_FOLDER_ID',
] as const;

const SECRET_KEYS = ['META_APP_SECRET', 'TIKTOK_CLIENT_SECRET', 'GDRIVE_PRIVATE_KEY'];

@Injectable()
export class SettingsService {
  constructor(
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {}

  private async getSettingsGroup(keys: readonly string[]) {
    const settings = await this.prisma.systemSetting.findMany({
      where: { key: { in: [...keys] } },
    });

    const result: Record<string, string> = {};
    for (const key of keys) {
      const found = settings.find((s) => s.key === key);
      if (found && SECRET_KEYS.includes(key)) {
        result[key] = found.value ? '••••' + found.value.slice(-4) : '';
      } else {
        result[key] = found?.value || '';
      }
    }
    return result;
  }

  private async updateSettingsGroup(
    keys: readonly string[],
    data: Record<string, string>,
    auditModule: string,
    auditAction: string,
    actorId: string,
    ip?: string,
  ) {
    const updates: { key: string; value: string }[] = [];

    for (const key of keys) {
      if (key in data) {
        const value = data[key];
        if (value && value.startsWith('••••')) continue;
        updates.push({ key, value: value || '' });
      }
    }

    for (const { key, value } of updates) {
      await this.prisma.systemSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    this.events.emit('audit.log', {
      module: auditModule,
      action: auditAction,
      actorId,
      ipAddress: ip,
      metadata: { updatedKeys: updates.map((u) => u.key) },
    });

    return { message: 'Settings updated', updatedKeys: updates.map((u) => u.key) };
  }

  /** Get a raw (unmasked) setting value from DB, falling back to env var */
  async getRawSetting(key: string): Promise<string> {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    return setting?.value || process.env[key] || '';
  }

  async getSocialSettings() {
    return this.getSettingsGroup(SOCIAL_SETTINGS_KEYS);
  }

  async updateSocialSettings(data: Record<string, string>, actorId: string, ip?: string) {
    return this.updateSettingsGroup(
      SOCIAL_SETTINGS_KEYS, data, 'SOCIALS', 'SOCIAL_ACCOUNT_CONNECTED', actorId, ip,
    );
  }

  async getStorageSettings() {
    return this.getSettingsGroup(STORAGE_SETTINGS_KEYS);
  }

  async updateStorageSettings(data: Record<string, string>, actorId: string, ip?: string) {
    return this.updateSettingsGroup(
      STORAGE_SETTINGS_KEYS, data, 'STORAGE', 'STORAGE_SETTINGS_UPDATED', actorId, ip,
    );
  }
}
