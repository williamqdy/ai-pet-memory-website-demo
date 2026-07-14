import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { SafeUser } from '../users/users.service';
import { UploadsService, type UploadedImageFile } from './uploads.service';

const allowedImageMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const getMaxFileSizeBytes = () => {
  const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 10;
  return maxFileSizeMb * 1024 * 1024;
};

@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: (_request, file, callback) => {
        if (!allowedImageMimeTypes.has(file.mimetype)) {
          callback(
            new BadRequestException('Only image files are allowed'),
            false,
          );
          return;
        }

        callback(null, true);
      },
      limits: {
        fileSize: getMaxFileSizeBytes(),
        files: 1,
      },
    }),
  )
  async uploadImage(
    @CurrentUser() user: SafeUser,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body('petId') petId?: string,
  ) {
    const uploadedFile = await this.uploadsService.uploadImage(
      user.id,
      file,
      petId,
    );

    return {
      data: {
        file: uploadedFile,
      },
      message: 'Image uploaded successfully',
    };
  }
}
