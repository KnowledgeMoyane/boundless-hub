import { Controller, Get, Post, Delete, Body, Param, Req, Res, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { SocialsService } from './socials.service';
import { FacebookOAuthService } from './facebook-oauth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ModuleAccessGuard } from '../../common/guards/module-access.guard';
import { RequireModule } from '../../common/decorators/module-access.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { randomBytes } from 'crypto';

@ApiTags('Socials')
@ApiBearerAuth()
@Controller('api/v1/socials')
@UseGuards(JwtAuthGuard, ModuleAccessGuard)
@RequireModule('SOCIALS')
export class SocialsController {
  constructor(
    private socialsService: SocialsService,
    private facebookOAuth: FacebookOAuthService,
    private config: ConfigService,
  ) {}

  // ── Facebook OAuth ──

  @Get('auth/facebook')
  authFacebook(@Res() res: Response, @CurrentUser() user: any) {
    const state = `${user.id}:${randomBytes(16).toString('hex')}`;
    const url = this.facebookOAuth.getAuthUrl(state);
    return res.redirect(url);
  }

  @Get('auth/facebook/callback')
  async authFacebookCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:5173');

    if (error) {
      return res.redirect(`${frontendUrl}/socials/accounts?error=${encodeURIComponent(error)}`);
    }

    if (!code || !state) {
      return res.redirect(`${frontendUrl}/socials/accounts?error=missing_code`);
    }

    const actorId = state.split(':')[0];
    if (!actorId) {
      return res.redirect(`${frontendUrl}/socials/accounts?error=invalid_state`);
    }

    try {
      const account = await this.facebookOAuth.handleCallback(code, actorId, req.ip);
      return res.redirect(
        `${frontendUrl}/socials/accounts?connected=facebook&account=${encodeURIComponent(account.accountName)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `${frontendUrl}/socials/accounts?error=${encodeURIComponent(err.message || 'oauth_failed')}`,
      );
    }
  }

  // ── Posts ──

  @Post('posts')
  createPost(@Body() body: any, @CurrentUser() user: any, @Req() req: Request) {
    return this.socialsService.createPost(body, user.id, req.ip);
  }

  @Get('posts')
  listPosts() {
    return this.socialsService.listPosts();
  }

  @Get('posts/:id')
  getPost(@Param('id') id: string) {
    return this.socialsService.getPost(id);
  }

  @Delete('posts/:id')
  deletePost(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request) {
    return this.socialsService.deletePost(id, user.id, req.ip);
  }

  @Get('accounts')
  listAccounts() {
    return this.socialsService.listAccounts();
  }

  @Post('media/presign')
  presignUpload(@Body() body: { fileName: string; contentType: string }) {
    return this.socialsService.getPresignedUrl(body.fileName, body.contentType);
  }
}
