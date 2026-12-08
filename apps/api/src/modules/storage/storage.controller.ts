import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Query,
  Param,
  Body,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { GoogleDriveService } from './google-drive.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ModuleAccessGuard } from '../../common/guards/module-access.guard';
import { RequireModule } from '../../common/decorators/module-access.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { EventEmitter2 } from '@nestjs/event-emitter';

@ApiTags('Storage')
@ApiBearerAuth()
@Controller('api/v1/storage')
@UseGuards(JwtAuthGuard, ModuleAccessGuard)
@RequireModule('STORAGE')
export class StorageController {
  constructor(
    private driveService: GoogleDriveService,
    private events: EventEmitter2,
  ) {}

  @Get('files')
  listFiles(@Query('folderId') folderId?: string) {
    return this.driveService.listFiles(folderId);
  }

  @Post('folders')
  async createFolder(
    @Body() body: { name: string; parentId?: string },
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const folder = await this.driveService.createFolder(body.name, body.parentId);
    this.events.emit('audit.log', {
      module: 'STORAGE',
      action: 'STORAGE_FOLDER_CREATED',
      actorId: user.id,
      resourceId: folder.id,
      ipAddress: req.ip,
      metadata: { name: body.name },
    });
    return folder;
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('folderId') folderId: string | undefined,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const result = await this.driveService.uploadFile(
      file.originalname,
      file.mimetype,
      file.buffer,
      folderId,
    );
    this.events.emit('audit.log', {
      module: 'STORAGE',
      action: 'STORAGE_FILE_UPLOADED',
      actorId: user.id,
      resourceId: result.id,
      ipAddress: req.ip,
      metadata: { name: file.originalname, size: file.size },
    });
    return result;
  }

  @Get('files/:id/download')
  async downloadFile(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { stream, name, mimeType } = await this.driveService.downloadFile(id);
    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}"`,
    });
    stream.pipe(res);
  }

  @Get('files/:id/preview')
  async previewFile(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { stream, mimeType } = await this.driveService.downloadFile(id);
    res.set({
      'Content-Type': mimeType,
      'Cache-Control': 'private, max-age=3600',
    });
    stream.pipe(res);
  }

  @Patch('files/:id')
  async renameFile(
    @Param('id') id: string,
    @Body() body: { name: string },
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const result = await this.driveService.renameFile(id, body.name);
    this.events.emit('audit.log', {
      module: 'STORAGE',
      action: 'STORAGE_FILE_RENAMED',
      actorId: user.id,
      resourceId: id,
      ipAddress: req.ip,
      metadata: { newName: body.name },
    });
    return result;
  }

  @Delete('files/:id')
  async deleteFile(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    await this.driveService.deleteFile(id);
    this.events.emit('audit.log', {
      module: 'STORAGE',
      action: 'STORAGE_FILE_DELETED',
      actorId: user.id,
      resourceId: id,
      ipAddress: req.ip,
    });
    return { message: 'File deleted' };
  }
}
