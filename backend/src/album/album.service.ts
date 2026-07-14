import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlbumPhotoDto } from './dto/create-album-photo.dto';
import { UpdateAlbumPhotoDto } from './dto/update-album-photo.dto';

const albumPhotoSelect = {
  id: true,
  petId: true,
  date: true,
  note: true,
  status: true,
  uploadedFileId: true,
  clientRequestId: true,
  createdAt: true,
  updatedAt: true,
  uploadedFile: { select: { url: true } },
} satisfies Prisma.AlbumPhotoSelect;

type AlbumPhotoRecord = Prisma.AlbumPhotoGetPayload<{
  select: typeof albumPhotoSelect;
}>;

type AlbumPhotoResponse = Omit<AlbumPhotoRecord, 'uploadedFile'> & {
  imageUrl: string;
};

const toDatabaseDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

@Injectable()
export class AlbumService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, petId: string): Promise<AlbumPhotoResponse[]> {
    await this.findOwnedPet(userId, petId);
    const photos = await this.prisma.albumPhoto.findMany({
      where: { petId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: albumPhotoSelect,
    });
    return photos.map((photo) => this.toResponse(photo));
  }

  async findOne(
    userId: string,
    petId: string,
    photoId: string,
  ): Promise<AlbumPhotoResponse> {
    await this.findOwnedPet(userId, petId);
    return this.toResponse(await this.findPhoto(petId, photoId));
  }

  async create(
    userId: string,
    petId: string,
    dto: CreateAlbumPhotoDto,
  ): Promise<AlbumPhotoResponse> {
    await this.findOwnedPet(userId, petId);

    const existingRequest = await this.prisma.albumPhoto.findUnique({
      where: {
        petId_clientRequestId: {
          petId,
          clientRequestId: dto.clientRequestId,
        },
      },
      select: albumPhotoSelect,
    });
    if (existingRequest) return this.toResponse(existingRequest);

    const upload = await this.findOwnedPetUpload(
      userId,
      petId,
      dto.uploadedFileId,
    );
    const associatedPhoto = await this.prisma.albumPhoto.findUnique({
      where: { uploadedFileId: upload.id },
      select: { id: true },
    });
    if (associatedPhoto) {
      throw new ConflictException(
        'Uploaded file is already used by an album photo',
      );
    }

    try {
      const photo = await this.prisma.albumPhoto.create({
        data: {
          clientRequestId: dto.clientRequestId,
          date: toDatabaseDate(dto.date),
          note: dto.note ?? null,
          petId,
          status: dto.status,
          uploadedFileId: upload.id,
        },
        select: albumPhotoSelect,
      });
      return this.toResponse(photo);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const repeatedRequest = await this.prisma.albumPhoto.findUnique({
          where: {
            petId_clientRequestId: {
              petId,
              clientRequestId: dto.clientRequestId,
            },
          },
          select: albumPhotoSelect,
        });
        if (repeatedRequest) return this.toResponse(repeatedRequest);
        throw new ConflictException(
          'Uploaded file is already used by an album photo',
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    petId: string,
    photoId: string,
    dto: UpdateAlbumPhotoDto,
  ): Promise<AlbumPhotoResponse> {
    const hasWritableField = ['date', 'note', 'status'].some(
      (field) =>
        Object.prototype.hasOwnProperty.call(dto, field) &&
        dto[field as keyof UpdateAlbumPhotoDto] !== undefined,
    );
    if (!hasWritableField) {
      throw new BadRequestException('At least one field is required');
    }

    await this.findOwnedPet(userId, petId);
    await this.findPhoto(petId, photoId);

    const data: Prisma.AlbumPhotoUncheckedUpdateInput = {};
    if (dto.date !== undefined) data.date = toDatabaseDate(dto.date);
    if (dto.note !== undefined) data.note = dto.note;
    if (dto.status !== undefined) data.status = dto.status;

    const photo = await this.prisma.albumPhoto.update({
      where: { id: photoId },
      data,
      select: albumPhotoSelect,
    });
    return this.toResponse(photo);
  }

  async remove(userId: string, petId: string, photoId: string) {
    await this.findOwnedPet(userId, petId);
    await this.findPhoto(petId, photoId);
    await this.prisma.albumPhoto.delete({ where: { id: photoId } });
    return { id: photoId };
  }

  private async findOwnedPet(userId: string, petId: string) {
    const pet = await this.prisma.pet.findFirst({
      where: { id: petId, userId },
      select: { id: true },
    });
    if (!pet) throw new NotFoundException('Pet not found');
    return pet;
  }

  private async findPhoto(petId: string, photoId: string) {
    const photo = await this.prisma.albumPhoto.findFirst({
      where: { id: photoId, petId },
      select: albumPhotoSelect,
    });
    if (!photo) throw new NotFoundException('Album photo not found');
    return photo;
  }

  private async findOwnedPetUpload(
    userId: string,
    petId: string,
    uploadedFileId: string,
  ) {
    const upload = await this.prisma.uploadedFile.findFirst({
      where: { id: uploadedFileId, userId, petId },
      select: { id: true },
    });
    if (!upload) throw new NotFoundException('Uploaded file not found');
    return upload;
  }

  private toResponse(photo: AlbumPhotoRecord): AlbumPhotoResponse {
    const { uploadedFile, ...safePhoto } = photo;
    return { ...safePhoto, imageUrl: uploadedFile.url };
  }
}
