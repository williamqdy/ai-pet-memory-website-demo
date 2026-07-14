import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PetStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTimelineEventDto } from './dto/create-timeline-event.dto';
import { UpdateTimelineEventDto } from './dto/update-timeline-event.dto';

type DemoEvent = {
  clientRequestId: string;
  date: string;
  imageUrl: string;
  note: string;
  status: PetStatus;
  title: string;
};

type DemoEventValues = [string, string, string, string, string];

const mapDemoEvents = (
  species: 'cat' | 'dog',
  status: PetStatus,
  values: DemoEventValues[],
): DemoEvent[] =>
  values.map(([key, date, imageUrl, note, title]) => ({
    clientRequestId: `demo-${status}-${species}-${key}`,
    date,
    imageUrl,
    note,
    status,
    title,
  }));

const activeDemoEvents = (species: 'cat' | 'dog'): DemoEvent[] =>
  mapDemoEvents(
    species,
    PetStatus.living,
    species === 'dog'
      ? [
          [
            'first-home',
            '2023-09-23',
            '/images/auth/album-page/bed.webp',
            '第一次把 TA 接回家，小小一只却把家里填得很满。',
            '第一次回家',
          ],
          [
            'first-walk',
            '2026-06-22',
            '/images/auth/album-page/play.webp',
            '第一次牵着 TA 出门散步，东闻闻西看看，像认识了整个世界。',
            '第一次散步',
          ],
          [
            'park',
            '2026-06-03',
            '/images/auth/album-page/garden.webp',
            '在公园里追着风跑了一会儿，留下了一段轻松的小回忆。',
            '第一次去公园',
          ],
          [
            'birthday',
            '2025-09-23',
            '/images/auth/album-page/birthday.webp',
            '给 TA 准备了小蛋糕，记录又长大一岁的日子。',
            '生日小记录',
          ],
        ]
      : [
          [
            'first-home',
            '2023-09-23',
            '/images/auth/album-page/bed.webp',
            '第一次把 TA 接回家，小小一只却把家里填得很满。',
            '第一次回家',
          ],
          [
            'scratch-board',
            '2026-06-22',
            '/images/auth/album-page/play.webp',
            '第一次认真研究猫抓板，抓一下、看一眼，像在宣布这是自己的新领地。',
            '第一次玩猫抓板',
          ],
          [
            'garden',
            '2026-06-03',
            '/images/auth/album-page/garden.webp',
            '在花园里闻闻草地、看看蝴蝶，留下了一段轻松的小回忆。',
            '花园里的小探险',
          ],
          [
            'birthday',
            '2025-09-23',
            '/images/auth/album-page/birthday.webp',
            '给 TA 准备了小蛋糕，记录又长大一岁的日子。',
            '生日小记录',
          ],
        ],
  );

const memorialDemoEvents = (species: 'cat' | 'dog'): DemoEvent[] =>
  mapDemoEvents(species, PetStatus.memorial, [
    [
      'first-home',
      '2019-06-22',
      '/images/auth/album-page/memorial1.webp',
      '那一天 TA 来到家里，也从那天开始成为家人。',
      '第一次回家',
    ],
    [
      'afternoon',
      '2021-04-18',
      '/images/auth/album-page/memorial2.webp',
      '阳光落在窗边，TA 安静地趴在那里，是很温柔的一段回忆。',
      '最喜欢的午后',
    ],
    [
      'birthday',
      '2023-09-23',
      '/images/auth/album-page/memorial3.webp',
      '那天给 TA 准备了小小的仪式，想把这份记忆认真保存下来。',
      '生日那天',
    ],
    species === 'dog'
      ? [
          'last-walk',
          '2025-11-08',
          '/images/auth/album-page/memorial4.webp',
          '那天走得很慢，但每一步都很珍贵。',
          '最后一次散步',
        ]
      : [
          'window',
          '2025-11-08',
          '/images/auth/album-page/memorial4.webp',
          '窗边那块阳光还在，想起 TA 曾经安静陪着我们的许多时刻。',
          '窗边的小日子',
        ],
  ]);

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

    const upload = await this.findOwnedPetUpload(
      userId,
      petId,
      dto.uploadedFileId,
    );

    try {
      return await this.prisma.timelineEvent.create({
        data: {
          clientRequestId: dto.clientRequestId,
          date: toDatabaseDate(dto.date),
          imageUrl: upload.url,
          note: dto.note ?? null,
          petId,
          status: dto.status,
          title: dto.title,
          uploadedFileId: upload.id,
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

  async seedDemo(userId: string, petId: string) {
    const pet = await this.findOwnedPet(userId, petId);
    const species = this.normalizeSpecies(pet.species);
    const demoEvents = [
      ...activeDemoEvents(species),
      ...memorialDemoEvents(species),
    ];

    await this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.pet.updateMany({
        where: { id: petId, userId, timelineSeededAt: null },
        data: { timelineSeededAt: new Date() },
      });
      if (claimed.count === 0) return;

      await transaction.timelineEvent.createMany({
        data: demoEvents.map((event) => ({
          ...event,
          date: toDatabaseDate(event.date),
          petId,
        })),
        skipDuplicates: true,
      });
    });

    return this.findAll(userId, petId);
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

  private normalizeSpecies(species: string): 'cat' | 'dog' {
    const normalized = species.trim().toLowerCase();
    return normalized === 'dog' || normalized.includes('狗') ? 'dog' : 'cat';
  }
}
