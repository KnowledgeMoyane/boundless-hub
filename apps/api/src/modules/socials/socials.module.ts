import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { MulterModule } from '@nestjs/platform-express';
import { SocialsController } from './socials.controller';
import { SocialsService } from './socials.service';
import { FacebookOAuthService } from './facebook-oauth.service';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    HttpModule,
    SettingsModule,
    MulterModule.register({ limits: { fileSize: 100 * 1024 * 1024 } }),
  ],
  controllers: [SocialsController],
  providers: [
    SocialsService,
    FacebookOAuthService,
    {
      provide: 'SOCIAL_PUBLISH_QUEUE',
      useFactory: (config: ConfigService) => {
        const connection = new IORedis(config.get<string>('REDIS_URL', 'redis://localhost:6379'), {
          maxRetriesPerRequest: null,
        });
        return new Queue('social-publish', { connection });
      },
      inject: [ConfigService],
    },
  ],
  exports: [SocialsService],
})
export class SocialsModule {}
