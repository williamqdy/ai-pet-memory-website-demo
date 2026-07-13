import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

export type UploadedImageFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

const allowedImageMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

@Injectable()
export class UploadsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async uploadImage(
    userId: string,
    file: UploadedImageFile | undefined,
    petId?: string,
  ) {
    this.validateImageFile(file);
    const normalizedPetId = petId?.trim() || undefined;

    if (normalizedPetId) {
      const pet = await this.prisma.pet.findFirst({
        where: { id: normalizedPetId, userId },
        select: { id: true },
      });

      if (!pet) {
        throw new NotFoundException('Pet not found');
      }
    }

    const storedFile = await this.storageService.saveImage(file);
    const uploadedFile = await this.prisma.uploadedFile.create({
      data: {
        filename: storedFile.filename,
        mimeType: storedFile.mimeType,
        originalName: file.originalname,
        petId: normalizedPetId,
        size: storedFile.size,
        storageKey: storedFile.storageKey,
        storageType: storedFile.storageType,
        url: storedFile.url,
        userId,
      },
    });

    return {
      id: uploadedFile.id,
      filename: uploadedFile.filename,
      mimeType: uploadedFile.mimeType,
      originalName: uploadedFile.originalName,
      size: uploadedFile.size,
      storageType: uploadedFile.storageType,
      url: uploadedFile.url,
    };
  }

  private validateImageFile(
    file: UploadedImageFile | undefined,
  ): asserts file is UploadedImageFile {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    if (!allowedImageMimeTypes.has(file.mimetype)) {
      throw new BadRequestException('Only image files are allowed');
    }

    if (file.size > this.getMaxFileSizeBytes()) {
      throw new BadRequestException('Image file is too large');
    }
  }

  private getMaxFileSizeBytes() {
    const maxFileSizeMb =
      Number(this.configService.get<string>('MAX_FILE_SIZE_MB')) || 10;

    return maxFileSizeMb * 1024 * 1024;
  }
}
