import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SocialsController } from './socials.controller';
import { SocialsService } from './socials.service';
import { FacebookOAuthService } from './facebook-oauth.service';

@Module({
  imports: [HttpModule],
  controllers: [SocialsController],
  providers: [SocialsService, FacebookOAuthService],
  exports: [SocialsService],
})
export class SocialsModule {}
