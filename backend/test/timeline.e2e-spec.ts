import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Injectable,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PetStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { PrismaService } from '../src/prisma/prisma.service';
import { TimelineModule } from '../src/timeline/timeline.module';

type TestPet = {
  id: string;
  species: string;
  timelineSeededAt: Date | null;
  userId: string;
};

type TestUpload = {
  id: string;
  petId: string;
  url: string;
  userId: string;
};

type TestTimelineEvent = {
  clientRequestId: string | null;
  createdAt: Date;
  date: Date;
  id: string;
  imageUrl: string;
  note: string | null;
  petId: string;
  status: PetStatus;
  title: string;
  updatedAt: Date;
  uploadedFileId: string | null;
};

type SerializedTimelineEvent = Omit<
  TestTimelineEvent,
  'createdAt' | 'date' | 'updatedAt'
> & {
  createdAt: string;
  date: string;
  updatedAt: string;
};

type TimelineEventResponseBody = {
  data: { event: SerializedTimelineEvent };
};

type TimelineEventsResponseBody = {
  data: { events: SerializedTimelineEvent[] };
};

const users = {
  'user-1': {
    id: 'user-1',
    email: 'owner@example.com',
    name: 'Owner',
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
  },
  'user-2': {
    id: 'user-2',
    email: 'other@example.com',
    name: 'Other',
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
  },
};

@Injectable()
class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const httpRequest = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: (typeof users)[keyof typeof users];
    }>();
    const userId = httpRequest.headers.authorization?.replace('Bearer ', '');
    const user = userId ? users[userId as keyof typeof users] : undefined;

    if (!user) throw new UnauthorizedException();
    httpRequest.user = user;
    return true;
  }
}

const createPrismaDouble = () => {
  const pets: TestPet[] = [
    {
      id: 'pet-1',
      species: 'cat',
      timelineSeededAt: null,
      userId: 'user-1',
    },
    {
      id: 'pet-2',
      species: 'dog',
      timelineSeededAt: null,
      userId: 'user-2',
    },
    {
      id: 'pet-3',
      species: 'cat',
      timelineSeededAt: null,
      userId: 'user-1',
    },
  ];
  const uploads: TestUpload[] = [
    {
      id: 'upload-1',
      petId: 'pet-1',
      url: '/uploads/owner.webp',
      userId: 'user-1',
    },
    {
      id: 'upload-2',
      petId: 'pet-2',
      url: '/uploads/foreign.webp',
      userId: 'user-2',
    },
    {
      id: 'upload-3',
      petId: 'pet-3',
      url: '/uploads/wrong-pet.webp',
      userId: 'user-1',
    },
  ];
  const events: TestTimelineEvent[] = [];
  let nextId = 1;

  const createEvent = (data: {
    clientRequestId?: string | null;
    date: Date;
    imageUrl: string;
    note?: string | null;
    petId: string;
    status: PetStatus;
    title: string;
    uploadedFileId?: string | null;
  }) => {
    const now = new Date(
      `2024-03-${String(nextId).padStart(2, '0')}T12:00:00.000Z`,
    );
    const event: TestTimelineEvent = {
      clientRequestId: data.clientRequestId ?? null,
      createdAt: now,
      date: data.date,
      id: `event-${nextId++}`,
      imageUrl: data.imageUrl,
      note: data.note ?? null,
      petId: data.petId,
      status: data.status,
      title: data.title,
      updatedAt: now,
      uploadedFileId: data.uploadedFileId ?? null,
    };
    events.push(event);
    return event;
  };

  const transaction = {
    pet: {
      updateMany: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string; timelineSeededAt: null; userId: string };
          data: { timelineSeededAt: Date };
        }) => {
          const pet = pets.find(
            (candidate) =>
              candidate.id === where.id &&
              candidate.userId === where.userId &&
              candidate.timelineSeededAt === null,
          );
          if (!pet) return { count: 0 };
          pet.timelineSeededAt = data.timelineSeededAt;
          return { count: 1 };
        },
      ),
    },
    timelineEvent: {
      createMany: jest.fn(
        ({
          data,
        }: {
          data: Array<
            Omit<
              TestTimelineEvent,
              'createdAt' | 'id' | 'updatedAt' | 'uploadedFileId'
            > & { uploadedFileId?: string | null }
          >;
        }) => {
          let count = 0;
          for (const candidate of data) {
            const duplicate = events.some(
              (event) =>
                event.petId === candidate.petId &&
                event.clientRequestId === candidate.clientRequestId,
            );
            if (!duplicate) {
              createEvent(candidate);
              count += 1;
            }
          }
          return { count };
        },
      ),
    },
  };

  const prisma = {
    pet: {
      findFirst: jest.fn(
        ({ where }: { where: { id: string; userId: string } }) =>
          pets.find(
            (pet) => pet.id === where.id && pet.userId === where.userId,
          ) ?? null,
      ),
    },
    uploadedFile: {
      findFirst: jest.fn(
        ({ where }: { where: { id: string; petId: string; userId: string } }) =>
          uploads.find(
            (upload) =>
              upload.id === where.id &&
              upload.petId === where.petId &&
              upload.userId === where.userId,
          ) ?? null,
      ),
    },
    timelineEvent: {
      create: jest.fn(({ data }: { data: Parameters<typeof createEvent>[0] }) =>
        createEvent(data),
      ),
      delete: jest.fn(({ where }: { where: { id: string } }) => {
        const index = events.findIndex((event) => event.id === where.id);
        return events.splice(index, 1)[0];
      }),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; petId: string } }) =>
          events.find(
            (event) => event.id === where.id && event.petId === where.petId,
          ) ?? null,
      ),
      findMany: jest.fn(({ where }: { where: { petId: string } }) =>
        events
          .filter((event) => event.petId === where.petId)
          .sort(
            (left, right) =>
              right.date.getTime() - left.date.getTime() ||
              right.createdAt.getTime() - left.createdAt.getTime(),
          ),
      ),
      findUnique: jest.fn(
        ({
          where,
        }: {
          where: {
            petId_clientRequestId: { clientRequestId: string; petId: string };
          };
        }) =>
          events.find(
            (event) =>
              event.petId === where.petId_clientRequestId.petId &&
              event.clientRequestId ===
                where.petId_clientRequestId.clientRequestId,
          ) ?? null,
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<TestTimelineEvent>;
        }) => {
          const event = events.find((candidate) => candidate.id === where.id);
          if (!event) throw new Error('Missing event');
          Object.assign(event, data, {
            updatedAt: new Date('2024-04-01T12:00:00.000Z'),
          });
          return event;
        },
      ),
    },
    $transaction: jest.fn(
      (callback: (client: typeof transaction) => Promise<void>) =>
        callback(transaction),
    ),
  };

  return { events, prisma, transaction };
};

describe('Timeline API (e2e)', () => {
  let app: INestApplication<App>;
  let testState: ReturnType<typeof createPrismaDouble>;

  const validCreate = {
    title: ' 第一次回家 ',
    date: '2024-02-29',
    note: ' 温暖的一天 ',
    status: PetStatus.living,
    uploadedFileId: 'upload-1',
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
  };

  beforeEach(async () => {
    testState = createPrismaDouble();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TimelineModule],
    })
      .overrideProvider(PrismaService)
      .useValue(testState.prisma)
      .overrideGuard(JwtAuthGuard)
      .useClass(TestAuthGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('requires authentication on Timeline routes', async () => {
    await request(app.getHttpServer())
      .get('/api/pets/pet-1/timeline-events')
      .expect(401);
  });

  it('creates, refetches, updates, and deletes a persisted event', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    const createdBody = created.body as TimelineEventResponseBody;

    expect(createdBody.data.event).toEqual(
      expect.objectContaining({
        title: '第一次回家',
        date: '2024-02-29T00:00:00.000Z',
        imageUrl: '/uploads/owner.webp',
        petId: 'pet-1',
      }),
    );

    const listed = await request(app.getHttpServer())
      .get('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    const listedBody = listed.body as TimelineEventsResponseBody;
    expect(listedBody.data.events).toHaveLength(1);

    const updated = await request(app.getHttpServer())
      .patch(`/api/pets/pet-1/timeline-events/${createdBody.data.event.id}`)
      .set('Authorization', 'Bearer user-1')
      .send({ date: '2024-03-01', note: '', title: '修改后的标题' })
      .expect(200);
    const updatedBody = updated.body as TimelineEventResponseBody;
    expect(updatedBody.data.event).toEqual(
      expect.objectContaining({
        date: '2024-03-01T00:00:00.000Z',
        note: null,
        title: '修改后的标题',
      }),
    );

    await request(app.getHttpServer())
      .delete(`/api/pets/pet-1/timeline-events/${createdBody.data.event.id}`)
      .set('Authorization', 'Bearer user-1')
      .expect(200);

    const afterDelete = await request(app.getHttpServer())
      .get('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    const afterDeleteBody = afterDelete.body as TimelineEventsResponseBody;
    expect(afterDeleteBody.data.events).toEqual([]);
  });

  it('rejects invalid dates, blank titles, invalid status, and unknown fields', async () => {
    await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .send({
        ...validCreate,
        title: '   ',
        date: '2023-02-29',
        status: 'active',
        clientRequestId: 'not-a-uuid',
        unknown: 'discarded',
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/timeline-events/missing')
      .set('Authorization', 'Bearer user-1')
      .send({ unknown: 'discarded' })
      .expect(400);
  });

  it('hides another user pet and rejects wrong-pet event access', async () => {
    await request(app.getHttpServer())
      .get('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-2')
      .expect(404);

    const foreignEvent = testState.events.push({
      clientRequestId: null,
      createdAt: new Date(),
      date: new Date('2024-01-01T00:00:00.000Z'),
      id: 'pet-3-event',
      imageUrl: '/images/demo.webp',
      note: null,
      petId: 'pet-3',
      status: PetStatus.living,
      title: 'Other pet event',
      updatedAt: new Date(),
      uploadedFileId: null,
    });
    expect(foreignEvent).toBe(1);

    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/timeline-events/pet-3-event')
      .set('Authorization', 'Bearer user-1')
      .send({ title: 'Cross-pet edit' })
      .expect(404);
    await request(app.getHttpServer())
      .delete('/api/pets/pet-1/timeline-events/pet-3-event')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
  });

  it.each(['upload-2', 'upload-3'])(
    'rejects foreign or wrong-pet upload %s',
    async (uploadedFileId) => {
      await request(app.getHttpServer())
        .post('/api/pets/pet-1/timeline-events')
        .set('Authorization', 'Bearer user-1')
        .send({ ...validCreate, uploadedFileId })
        .expect(404);
    },
  );

  it('returns 404 for missing events', async () => {
    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/timeline-events/missing')
      .set('Authorization', 'Bearer user-1')
      .send({ title: 'Still missing' })
      .expect(404);
    await request(app.getHttpServer())
      .delete('/api/pets/pet-1/timeline-events/missing')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
  });

  it('returns the same event for a repeated client request id', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    const repeated = await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    const firstBody = first.body as TimelineEventResponseBody;
    const repeatedBody = repeated.body as TimelineEventResponseBody;

    expect(repeatedBody.data.event.id).toBe(firstBody.data.event.id);
    expect(testState.events).toHaveLength(1);
  });

  it('seeds once and does not recreate a deleted demo event', async () => {
    const firstSeed = await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events/seed-demo')
      .set('Authorization', 'Bearer user-1')
      .expect(201);
    const firstSeedBody = firstSeed.body as TimelineEventsResponseBody;
    expect(firstSeedBody.data.events).toHaveLength(8);

    const deletedId = firstSeedBody.data.events[0].id;
    await request(app.getHttpServer())
      .delete(`/api/pets/pet-1/timeline-events/${deletedId}`)
      .set('Authorization', 'Bearer user-1')
      .expect(200);

    const repeatedSeed = await request(app.getHttpServer())
      .post('/api/pets/pet-1/timeline-events/seed-demo')
      .set('Authorization', 'Bearer user-1')
      .expect(201);
    const repeatedSeedBody = repeatedSeed.body as TimelineEventsResponseBody;
    expect(repeatedSeedBody.data.events).toHaveLength(7);
    expect(
      repeatedSeedBody.data.events.some((event) => event.id === deletedId),
    ).toBe(false);
    expect(
      testState.transaction.timelineEvent.createMany,
    ).toHaveBeenCalledTimes(1);
  });
});
