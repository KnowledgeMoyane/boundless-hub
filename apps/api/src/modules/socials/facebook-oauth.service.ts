import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { SocialPlatform } from '@prisma/client';

const FB_AUTH_URL = 'https://www.facebook.com/v21.0/dialog/oauth';
const FB_TOKEN_URL = 'https://graph.facebook.com/v21.0/oauth/access_token';
const FB_ME_URL = 'https://graph.facebook.com/v21.0/me';
const FB_LONG_LIVED_URL = 'https://graph.facebook.com/v21.0/oauth/access_token';

// Facebook page permissions needed for posting
const SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'pages_manage_metadata',
].join(',');

@Injectable()
export class FacebookOAuthService {
  private readonly appId: string;
  private readonly appSecret: string;
  private readonly callbackUrl: string;

  constructor(
    private config: ConfigService,
    private http: HttpService,
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {
    this.appId = this.config.get<string>('META_APP_ID', '');
    this.appSecret = this.config.get<string>('META_APP_SECRET', '');
    this.callbackUrl = this.config.get<string>('META_CALLBACK_URL', '');
  }

  /** Build the Facebook OAuth authorization URL and return it */
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.callbackUrl,
      scope: SCOPES,
      response_type: 'code',
      state,
    });
    return `${FB_AUTH_URL}?${params.toString()}`;
  }

  /** Exchange the authorization code for tokens and upsert the SocialAccount */
  async handleCallback(code: string, actorId: string, ip?: string) {
    // 1. Exchange code for short-lived token
    const { data: tokenData } = await firstValueFrom(
      this.http.get(FB_TOKEN_URL, {
        params: {
          client_id: this.appId,
          client_secret: this.appSecret,
          redirect_uri: this.callbackUrl,
          code,
        },
      }),
    ).catch((err) => {
      throw new BadRequestException(
        `Facebook token exchange failed: ${err.response?.data?.error?.message || err.message}`,
      );
    });

    const shortLivedToken: string = tokenData.access_token;

    // 2. Exchange for long-lived token (~60 days)
    const { data: longLivedData } = await firstValueFrom(
      this.http.get(FB_LONG_LIVED_URL, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: this.appId,
          client_secret: this.appSecret,
          fb_exchange_token: shortLivedToken,
        },
      }),
    ).catch((err) => {
      throw new InternalServerErrorException(
        `Long-lived token exchange failed: ${err.response?.data?.error?.message || err.message}`,
      );
    });

    const accessToken: string = longLivedData.access_token;
    const expiresInSeconds: number = longLivedData.expires_in || 5184000; // default 60 days

    // 3. Fetch user profile
    const { data: profile } = await firstValueFrom(
      this.http.get(FB_ME_URL, {
        params: { fields: 'id,name', access_token: accessToken },
      }),
    );

    // 4. Upsert social account
    const account = await this.prisma.socialAccount.upsert({
      where: {
        platform_platformUserId: {
          platform: SocialPlatform.FACEBOOK,
          platformUserId: profile.id,
        },
      },
      update: {
        accountName: profile.name,
        accessToken,
        tokenExpiresAt: new Date(Date.now() + expiresInSeconds * 1000),
        updatedAt: new Date(),
      },
      create: {
        platform: SocialPlatform.FACEBOOK,
        platformUserId: profile.id,
        accountName: profile.name,
        accessToken,
        tokenExpiresAt: new Date(Date.now() + expiresInSeconds * 1000),
      },
    });

    this.events.emit('audit.log', {
      module: 'SOCIALS',
      action: 'FACEBOOK_ACCOUNT_CONNECTED',
      actorId,
      resourceId: account.id,
      ipAddress: ip,
      metadata: { accountName: profile.name, platformUserId: profile.id },
    });

    return {
      id: account.id,
      platform: account.platform,
      accountName: account.accountName,
      tokenExpiresAt: account.tokenExpiresAt,
    };
  }
}
