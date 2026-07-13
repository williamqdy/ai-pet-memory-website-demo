import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import type { UploadedImageFile } from '../uploads/uploads.service';

type StoredFileMetadata = {
  filename: string;
  mimeType: string;
  size: number;
  storageKey: string;
  storageType: 'local';
  url: string;
};

const mimeExtensionMap: Record<string, string> = {
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class StorageService {
  constructor(private readonly configService: ConfigService) {}

  async saveImage(file: UploadedImageFile): Promise<StoredFileMetadata> {
    const uploadDir = this.getUploadDir();
    const extension = this.getSafeExtension(file);
    const filename = `${Date.now()}-${randomUUID().slice(0, 12)}.${extension}`;
    const storageKey = `uploads/${filename}`;
    const filePath = resolve(uploadDir, filename);

    try {
      await mkdir(uploadDir, { recursive: true });
      await writeFile(filePath, file.buffer);
    } catch {
      throw new InternalServerErrorException('Failed to save uploaded file');
    }

    return {
      filename,
      mimeType: file.mimetype,
      size: file.size,
      storageKey,
      storageType: 'local',
      url: `${this.getPublicUploadBaseUrl()}/${filename}`,
    };
  }

  getUploadDir() {
    const configuredDir =
      this.configService.get<string>('UPLOAD_DIR') || './uploads';

    return resolve(process.cwd(), configuredDir);
  }

  private getPublicUploadBaseUrl() {
    const baseUrl =
      this.configService.get<string>('PUBLIC_UPLOAD_BASE_URL') ||
      'http://localhost:3000/uploads';

    return baseUrl.replace(/\/+$/, '');
  }

  private getSafeExtension(file: UploadedImageFile) {
    const extensionFromMime = mimeExtensionMap[file.mimetype];

    if (extensionFromMime) {
      return extensionFromMime;
    }

    const originalExtension = extname(file.originalname)
      .replace('.', '')
      .toLowerCase();

    return originalExtension || 'bin';
  }
}
