import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { SocialPlatform } from '@prisma/client';

const FB_AUTH_URL = 'https://www.facebook.com/v21.0/dialog/oauth';
const FB_TOKEN_URL = 'https://graph.facebook.com/v21.0/oauth/access_token';
const FB_LONG_LIVED_URL = 'https://graph.facebook.com/v21.0/oauth/access_token';
const FB_ACCOUNTS_URL = 'https://graph.facebook.com/v21.0/me/accounts';

const SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'pages_manage_metadata',
  'instagram_basic',
  'instagram_content_publish',
  'business_management',
].join(',');

@Injectable()
export class FacebookOAuthService {
  constructor(
    private http: HttpService,
    private prisma: PrismaService,
    private settings: SettingsService,
    private events: EventEmitter2,
  ) {}

  private async getMetaCredentials() {
    const [appId, appSecret, callbackUrl] = await Promise.all([
      this.settings.getRawSetting('META_APP_ID'),
      this.settings.getRawSetting('META_APP_SECRET'),
      this.settings.getRawSetting('META_CALLBACK_URL'),
    ]);

    if (!appId || !appSecret) {
      throw new BadRequestException('Meta App ID and App Secret must be configured in Settings before connecting.');
    }

    return {
      appId,
      appSecret,
      callbackUrl: callbackUrl || 'http://localhost:3000/api/v1/socials/auth/facebook/callback',
    };
  }

  async getAuthUrl(state: string): Promise<string> {
    const { appId, callbackUrl } = await this.getMetaCredentials();

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: callbackUrl,
      scope: SCOPES,
      response_type: 'code',
      state,
    });
    return `${FB_AUTH_URL}?${params.toString()}`;
  }

  async handleCallback(code: string, actorId: string, ip?: string) {
    const { appId, appSecret, callbackUrl } = await this.getMetaCredentials();

    // 1. Exchange code for short-lived token
    const { data: tokenData } = await firstValueFrom(
      this.http.get(FB_TOKEN_URL, {
        params: {
          client_id: appId,
          client_secret: appSecret,
          redirect_uri: callbackUrl,
          code,
        },
      }),
    ).catch((err) => {
      throw new BadRequestException(
        `Facebook token exchange failed: ${err.response?.data?.error?.message || err.message}`,
      );
    });

    const shortLivedToken: string = tokenData.access_token;

    // 2. Exchange for long-lived user token (~60 days)
    const { data: longLivedData } = await firstValueFrom(
      this.http.get(FB_LONG_LIVED_URL, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: appId,
          client_secret: appSecret,
          fb_exchange_token: shortLivedToken,
        },
      }),
    ).catch((err) => {
      throw new InternalServerErrorException(
        `Long-lived token exchange failed: ${err.response?.data?.error?.message || err.message}`,
      );
    });

    const longLivedUserToken: string = longLivedData.access_token;

    // 3. Fetch Pages the user manages
    const { data: pagesData } = await firstValueFrom(
      this.http.get(FB_ACCOUNTS_URL, {
        params: {
          access_token: longLivedUserToken,
          fields: 'id,name,access_token,category,tasks',
          limit: 100,
        },
      }),
    ).catch((err) => {
      throw new InternalServerErrorException(
        `Failed to fetch pages: ${err.response?.data?.error?.message || err.message}`,
      );
    });

    console.log('[Meta OAuth] /me/accounts response:', JSON.stringify(pagesData));

    // If /me/accounts is empty, try fetching via Business accounts
    if (!pagesData.data?.length) {
      try {
        const { data: bizData } = await firstValueFrom(
          this.http.get('https://graph.facebook.com/v21.0/me', {
            params: {
              fields: 'id,name,businesses{id,name,owned_pages{id,name,access_token}}',
              access_token: longLivedUserToken,
            },
          }),
        );
        console.log('[Meta OAuth] /me with businesses:', JSON.stringify(bizData));

        // Extract pages from businesses
        if (bizData.businesses?.data) {
          for (const biz of bizData.businesses.data) {
            if (biz.owned_pages?.data) {
              for (const page of biz.owned_pages.data) {
                pagesData.data.push(page);
              }
            }
          }
        }
      } catch (bizErr: any) {
        console.log('[Meta OAuth] Business lookup failed (may need business_management permission):', bizErr.response?.data?.error?.message || bizErr.message);
      }
    }

    const pages: Array<{ id: string; name: string; access_token: string }> = pagesData.data || [];
    if (!pages.length) {
      // Check what permissions were actually granted
      const { data: permsData } = await firstValueFrom(
        this.http.get('https://graph.facebook.com/v21.0/me/permissions', {
          params: { access_token: longLivedUserToken },
        }),
      ).catch(() => ({ data: { data: [] } }));
      console.log('[Meta OAuth] Granted permissions:', JSON.stringify(permsData));

      throw new BadRequestException(
        'No Facebook Pages found. Make sure you selected a Page during authorization and that your app has pages_show_list permission.',
      );
    }

    const connectedAccounts: Array<{ id: string; platform: string; accountName: string; tokenExpiresAt: Date | null }> = [];

    for (const page of pages) {
      const fbAccount = await this.prisma.socialAccount.upsert({
        where: {
          platform_platformUserId: {
            platform: SocialPlatform.FACEBOOK,
            platformUserId: page.id,
          },
        },
        update: {
          accountName: page.name,
          accessToken: page.access_token,
          tokenExpiresAt: null,
          updatedAt: new Date(),
        },
        create: {
          platform: SocialPlatform.FACEBOOK,
          platformUserId: page.id,
          accountName: page.name,
          accessToken: page.access_token,
          tokenExpiresAt: null,
        },
      });

      connectedAccounts.push({
        id: fbAccount.id,
        platform: fbAccount.platform,
        accountName: fbAccount.accountName,
        tokenExpiresAt: fbAccount.tokenExpiresAt,
      });

      // Check if this page has an Instagram Business Account connected
      try {
        const { data: igData } = await firstValueFrom(
          this.http.get(`https://graph.facebook.com/v21.0/${page.id}`, {
            params: {
              fields: 'instagram_business_account{id,username}',
              access_token: page.access_token,
            },
          }),
        );

        if (igData.instagram_business_account) {
          const igAccount = igData.instagram_business_account;
          const igName = igAccount.username || `${page.name} (Instagram)`;

          const igRecord = await this.prisma.socialAccount.upsert({
            where: {
              platform_platformUserId: {
                platform: SocialPlatform.INSTAGRAM,
                platformUserId: igAccount.id,
              },
            },
            update: {
              accountName: igName,
              accessToken: page.access_token,
              tokenExpiresAt: null,
              updatedAt: new Date(),
            },
            create: {
              platform: SocialPlatform.INSTAGRAM,
              platformUserId: igAccount.id,
              accountName: igName,
              accessToken: page.access_token,
              tokenExpiresAt: null,
            },
          });

          connectedAccounts.push({
            id: igRecord.id,
            platform: igRecord.platform,
            accountName: igRecord.accountName,
            tokenExpiresAt: igRecord.tokenExpiresAt,
          });
        }
      } catch {
        // Page may not have an IG Business Account — skip
      }
    }

    this.events.emit('audit.log', {
      module: 'SOCIALS',
      action: 'META_ACCOUNTS_CONNECTED',
      actorId,
      ipAddress: ip,
      metadata: {
        accounts: connectedAccounts.map((a) => ({ platform: a.platform, name: a.accountName })),
      },
    });

    return connectedAccounts;
  }
}
