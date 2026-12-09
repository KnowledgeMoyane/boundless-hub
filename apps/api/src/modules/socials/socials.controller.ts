import { Controller, Get, Post, Delete, Body, Param, Req, Res, Query, UseGuards, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { join } from 'path';
import { mkdirSync, writeFileSync } from 'fs';
import { randomBytes } from 'crypto';
import { SocialsService } from './socials.service';
import { FacebookOAuthService } from './facebook-oauth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ModuleAccessGuard } from '../../common/guards/module-access.guard';
import { RequireModule } from '../../common/decorators/module-access.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Socials')
@Controller('api/v1/socials')
export class SocialsController {
  private readonly uploadsDir = join(process.cwd(), 'uploads', 'social-media');

  constructor(
    private socialsService: SocialsService,
    private facebookOAuth: FacebookOAuthService,
    private config: ConfigService,
  ) {
    mkdirSync(this.uploadsDir, { recursive: true });
  }

  // ── Facebook OAuth ──

  @Get('auth/facebook')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  async authFacebook(@CurrentUser() user: any) {
    // Return the URL as JSON — frontend will redirect via window.location
    const state = `${user.id}:${randomBytes(16).toString('hex')}`;
    const url = await this.facebookOAuth.getAuthUrl(state);
    return { url };
  }

  // No auth guard — Facebook redirects here without a JWT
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
      const accounts = await this.facebookOAuth.handleCallback(code, actorId, req.ip);
      const names = accounts.map((a) => a.accountName).join(', ');
      return res.redirect(
        `${frontendUrl}/socials/accounts?connected=meta&account=${encodeURIComponent(names)}`,
      );
    } catch (err: any) {
      return res.redirect(
        `${frontendUrl}/socials/accounts?error=${encodeURIComponent(err.message || 'oauth_failed')}`,
      );
    }
  }

  // ── Posts ──

  @Post('posts')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  createPost(@Body() body: any, @CurrentUser() user: any, @Req() req: Request) {
    return this.socialsService.createPost(body, user.id, req.ip);
  }

  @Get('posts')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  listPosts() {
    return this.socialsService.listPosts();
  }

  @Get('posts/:id')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  getPost(@Param('id') id: string) {
    return this.socialsService.getPost(id);
  }

  @Delete('posts/:id')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  deletePost(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request) {
    return this.socialsService.deletePost(id, user.id, req.ip);
  }

  @Get('accounts')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  listAccounts() {
    return this.socialsService.listAccounts();
  }

  @Post('media/upload')
  @UseGuards(JwtAuthGuard, ModuleAccessGuard)
  @RequireModule('SOCIALS')
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  async uploadMedia(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided');

    // Save to local filesystem with a unique name
    const ext = file.originalname.includes('.') ? '.' + file.originalname.split('.').pop() : '';
    const fileName = `${randomBytes(16).toString('hex')}${ext}`;
    const filePath = join(this.uploadsDir, fileName);
    writeFileSync(filePath, file.buffer);

    // Return both the local path (for Facebook direct upload) and a served URL (for Instagram)
    return { filePath, fileName, name: file.originalname, mimeType: file.mimetype };
  }

  // Serve uploaded media files (for preview in frontend)
  @Get('media/files/:filename')
  async serveMedia(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = join(this.uploadsDir, filename);
    return res.sendFile(filePath);
  }
}
