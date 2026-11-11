import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PetStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGrowthRecordDto } from './dto/create-growth-record.dto';
import { UpdateGrowthRecordDto } from './dto/update-growth-record.dto';

export const GROWTH_RECORD_TYPES = [
  '疫苗',
  '驱虫',
  '体检',
  '绝育',
  '护理',
  '其他',
  '健康',
  '就诊',
  '疫苗/绝育',
] as const;

export const GROWTH_RECORD_TEMPLATE_KEYS = [
  'vaccine-default-example',
  'deworm-default-example',
] as const;

const unifiedRecordTypes = [
  '疫苗',
  '驱虫',
  '体检',
  '绝育',
  '护理',
  '其他',
] as const;

const recordTypesByStatus: Record<PetStatus, readonly string[]> = {
  living: unifiedRecordTypes,
  memorial: [...unifiedRecordTypes, '健康', '就诊', '疫苗/绝育'],
};

const growthRecordSelect = {
  id: true,
  petId: true,
  type: true,
  title: true,
  description: true,
  recordDate: true,
  nextReminder: true,
  location: true,
  note: true,
  completed: true,
  status: true,
  clientRequestId: true,
  templateKey: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.GrowthRecordSelect;

type GrowthRecordData = Prisma.GrowthRecordGetPayload<{
  select: typeof growthRecordSelect;
}>;

type GrowthRecordResponse = Omit<
  GrowthRecordData,
  'recordDate' | 'nextReminder'
> & {
  recordDate: string;
  nextReminder: string | null;
};

type PrismaClientOrTransaction = PrismaService | Prisma.TransactionClient;

const toDatabaseDate = (date: string) => new Date(`${date}T00:00:00.000Z`);
const toDateOnly = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class GrowthRecordsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, petId: string) {
    await this.findOwnedPet(userId, petId);
    const records = await this.prisma.growthRecord.findMany({
      where: { petId, userId },
      orderBy: [{ recordDate: 'desc' }, { createdAt: 'desc' }],
      select: growthRecordSelect,
    });
    return records.map((record) => this.toResponse(record));
  }

  async findOne(userId: string, id: string) {
    return this.toResponse(await this.findRecord(userId, id));
  }

  async findHandledExampleTemplateKeys(userId: string, petId: string) {
    await this.findOwnedPet(userId, petId);
    const states = await this.prisma.growthRecordExampleState.findMany({
      where: { userId, petId },
      orderBy: { createdAt: 'asc' },
      select: { templateKey: true },
    });
    return states.map((state) => state.templateKey);
  }

  async handleExample(userId: string, petId: string, templateKey: string) {
    await this.findOwnedPet(userId, petId);
    await this.upsertHandledExampleState(
      this.prisma,
      userId,
      petId,
      templateKey,
    );
    return templateKey;
  }

  async create(userId: string, dto: CreateGrowthRecordDto) {
    await this.findOwnedPet(userId, dto.petId);
    this.assertTypeMatchesStatus(dto.type, dto.status);

    if (dto.clientRequestId) {
      const existing = await this.prisma.growthRecord.findUnique({
        where: {
          petId_clientRequestId: {
            petId: dto.petId,
            clientRequestId: dto.clientRequestId,
          },
        },
        select: growthRecordSelect,
      });
      if (existing && (await this.isOwnedRecord(userId, existing.id))) {
        const templateKey = existing.templateKey ?? dto.templateKey;
        if (this.isExampleTemplateKey(templateKey)) {
          await this.upsertHandledExampleState(
            this.prisma,
            userId,
            dto.petId,
            templateKey,
          );
        }
        return this.toResponse(existing);
      }
    }

    const templateKey = dto.templateKey;
    const data: Prisma.GrowthRecordUncheckedCreateInput = {
      userId,
      petId: dto.petId,
      type: dto.type,
      title: dto.title,
      description: dto.description ?? null,
      recordDate: toDatabaseDate(dto.recordDate),
      nextReminder: dto.nextReminder ? toDatabaseDate(dto.nextReminder) : null,
      location: dto.location ?? null,
      note: dto.note ?? null,
      completed: dto.completed ?? true,
      status: dto.status,
      clientRequestId: dto.clientRequestId ?? null,
      templateKey: templateKey ?? null,
    };

    try {
      const record = templateKey
        ? await this.prisma.$transaction(async (transaction) => {
            const created = await transaction.growthRecord.create({
              data,
              select: growthRecordSelect,
            });
            await this.upsertHandledExampleState(
              transaction,
              userId,
              dto.petId,
              templateKey,
            );
            return created;
          })
        : await this.prisma.growthRecord.create({
            data,
            select: growthRecordSelect,
          });
      return this.toResponse(record);
    } catch (error) {
      if (
        dto.clientRequestId &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const repeated = await this.prisma.growthRecord.findUnique({
          where: {
            petId_clientRequestId: {
              petId: dto.petId,
              clientRequestId: dto.clientRequestId,
            },
          },
          select: growthRecordSelect,
        });
        if (repeated && (await this.isOwnedRecord(userId, repeated.id))) {
          const templateKey = repeated.templateKey ?? dto.templateKey;
          if (this.isExampleTemplateKey(templateKey)) {
            await this.upsertHandledExampleState(
              this.prisma,
              userId,
              dto.petId,
              templateKey,
            );
          }
          return this.toResponse(repeated);
        }
      }
      throw error;
    }
  }

  async update(userId: string, id: string, dto: UpdateGrowthRecordDto) {
    const writableFields = [
      'type',
      'title',
      'description',
      'recordDate',
      'nextReminder',
      'location',
      'note',
      'completed',
      'status',
    ] as const;
    const hasWritableField = writableFields.some(
      (field) =>
        Object.prototype.hasOwnProperty.call(dto, field) &&
        dto[field] !== undefined,
    );
    if (!hasWritableField) {
      throw new BadRequestException('At least one field is required');
    }

    const existing = await this.findRecord(userId, id);
    this.assertTypeMatchesStatus(
      dto.type ?? existing.type,
      dto.status ?? existing.status,
    );

    const data: Prisma.GrowthRecordUncheckedUpdateInput = {};
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.recordDate !== undefined)
      data.recordDate = toDatabaseDate(dto.recordDate);
    if (dto.nextReminder !== undefined) {
      data.nextReminder = dto.nextReminder
        ? toDatabaseDate(dto.nextReminder)
        : null;
    }
    if (dto.location !== undefined) data.location = dto.location;
    if (dto.note !== undefined) data.note = dto.note;
    if (dto.completed !== undefined) data.completed = dto.completed;
    if (dto.status !== undefined) data.status = dto.status;

    const record = await this.prisma.growthRecord.update({
      where: { id },
      data,
      select: growthRecordSelect,
    });
    return this.toResponse(record);
  }

  async remove(userId: string, id: string) {
    await this.findRecord(userId, id);
    await this.prisma.growthRecord.delete({ where: { id } });
    return { id };
  }

  private assertTypeMatchesStatus(type: string, status: PetStatus) {
    if (!recordTypesByStatus[status].includes(type)) {
      throw new BadRequestException(
        'type is not available for the record status',
      );
    }
  }

  private async findOwnedPet(userId: string, petId: string) {
    const pet = await this.prisma.pet.findFirst({
      where: { id: petId, userId },
      select: { id: true },
    });
    if (!pet) throw new NotFoundException('Pet not found');
    return pet;
  }

  private async findRecord(userId: string, id: string) {
    const record = await this.prisma.growthRecord.findFirst({
      where: { id, userId, pet: { userId } },
      select: growthRecordSelect,
    });
    if (!record) throw new NotFoundException('Growth record not found');
    return record;
  }

  private async isOwnedRecord(userId: string, id: string) {
    return Boolean(
      await this.prisma.growthRecord.findFirst({
        where: { id, userId, pet: { userId } },
        select: { id: true },
      }),
    );
  }

  private isExampleTemplateKey(
    templateKey?: string | null,
  ): templateKey is (typeof GROWTH_RECORD_TEMPLATE_KEYS)[number] {
    return (
      typeof templateKey === 'string' &&
      (GROWTH_RECORD_TEMPLATE_KEYS as readonly string[]).includes(templateKey)
    );
  }

  private async upsertHandledExampleState(
    prisma: PrismaClientOrTransaction,
    userId: string,
    petId: string,
    templateKey: string,
  ) {
    return prisma.growthRecordExampleState.upsert({
      where: { petId_templateKey: { petId, templateKey } },
      create: { userId, petId, templateKey },
      update: { handledAt: new Date() },
      select: { templateKey: true },
    });
  }

  private toResponse(record: GrowthRecordData): GrowthRecordResponse {
    return {
      ...record,
      recordDate: toDateOnly(record.recordDate),
      nextReminder: record.nextReminder
        ? toDateOnly(record.nextReminder)
        : null,
    };
  }
}
