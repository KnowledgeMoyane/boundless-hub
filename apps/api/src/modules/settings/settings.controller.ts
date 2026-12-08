import { Controller, Get, Patch, Body, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('api/v1/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Get('socials')
  getSocialSettings() {
    return this.settingsService.getSocialSettings();
  }

  @Patch('socials')
  updateSocialSettings(
    @Body() body: Record<string, string>,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    return this.settingsService.updateSocialSettings(body, user.id, req.ip);
  }

  @Get('storage')
  getStorageSettings() {
    return this.settingsService.getStorageSettings();
  }

  @Patch('storage')
  updateStorageSettings(
    @Body() body: Record<string, string>,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    return this.settingsService.updateStorageSettings(body, user.id, req.ip);
  }
}
