import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTimelineEventDto } from './dto/create-timeline-event.dto';
import { UpdateTimelineEventDto } from './dto/update-timeline-event.dto';

const toDatabaseDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

@Injectable()
export class TimelineService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, petId: string) {
    await this.findOwnedPet(userId, petId);
    return this.prisma.timelineEvent.findMany({
      where: { petId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(userId: string, petId: string, dto: CreateTimelineEventDto) {
    await this.findOwnedPet(userId, petId);
    const uniqueWhere = {
      petId_clientRequestId: { petId, clientRequestId: dto.clientRequestId },
    };
    const existing = await this.prisma.timelineEvent.findUnique({
      where: uniqueWhere,
    });
    if (existing) return existing;

    const upload = dto.uploadedFileId
      ? await this.findOwnedPetUpload(userId, petId, dto.uploadedFileId)
      : null;

    try {
      return await this.prisma.timelineEvent.create({
        data: {
          clientRequestId: dto.clientRequestId,
          date: toDatabaseDate(dto.date),
          imageUrl: upload?.url ?? null,
          note: dto.note ?? null,
          petId,
          status: dto.status,
          title: dto.title,
          uploadedFileId: upload?.id ?? null,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const repeated = await this.prisma.timelineEvent.findUnique({
          where: uniqueWhere,
        });
        if (repeated) return repeated;
      }
      throw error;
    }
  }

  async update(
    userId: string,
    petId: string,
    eventId: string,
    dto: UpdateTimelineEventDto,
  ) {
    const writableFields = [
      'title',
      'date',
      'note',
      'status',
      'uploadedFileId',
    ] as const;
    const hasWritableField = writableFields.some(
      (field) =>
        Object.prototype.hasOwnProperty.call(dto, field) &&
        dto[field] !== undefined,
    );

    if (!hasWritableField) {
      throw new BadRequestException('At least one field is required');
    }

    await this.findOwnedPet(userId, petId);
    await this.findEvent(petId, eventId);

    const data: Prisma.TimelineEventUncheckedUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.date !== undefined) data.date = toDatabaseDate(dto.date);
    if (dto.note !== undefined) data.note = dto.note;
    if (dto.status !== undefined) data.status = dto.status;

    if (dto.uploadedFileId !== undefined) {
      const upload = await this.findOwnedPetUpload(
        userId,
        petId,
        dto.uploadedFileId,
      );
      data.uploadedFileId = upload.id;
      data.imageUrl = upload.url;
    }

    return this.prisma.timelineEvent.update({
      where: { id: eventId },
      data,
    });
  }

  async remove(userId: string, petId: string, eventId: string) {
    await this.findOwnedPet(userId, petId);
    await this.findEvent(petId, eventId);
    await this.prisma.timelineEvent.delete({ where: { id: eventId } });
    return { id: eventId };
  }

  private async findOwnedPet(userId: string, petId: string) {
    const pet = await this.prisma.pet.findFirst({
      where: { id: petId, userId },
      select: { id: true, species: true },
    });
    if (!pet) throw new NotFoundException('Pet not found');
    return pet;
  }

  private async findEvent(petId: string, eventId: string) {
    const event = await this.prisma.timelineEvent.findFirst({
      where: { id: eventId, petId },
    });
    if (!event) throw new NotFoundException('Timeline event not found');
    return event;
  }

  private async findOwnedPetUpload(
    userId: string,
    petId: string,
    uploadedFileId: string,
  ) {
    const upload = await this.prisma.uploadedFile.findFirst({
      where: { id: uploadedFileId, userId, petId },
      select: { id: true, url: true },
    });
    if (!upload) throw new NotFoundException('Uploaded file not found');
    return upload;
  }
}
