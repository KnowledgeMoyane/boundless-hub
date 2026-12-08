import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { StorageController } from './storage.controller';
import { GoogleDriveService } from './google-drive.service';

@Module({
  imports: [
    MulterModule.register({
      limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
    }),
  ],
  controllers: [StorageController],
  providers: [GoogleDriveService],
  exports: [GoogleDriveService],
})
export class StorageModule {}
