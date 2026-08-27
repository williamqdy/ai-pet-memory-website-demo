import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PetStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

type AuthEnvelope = {
  data: {
    accessToken: string;
    user: { id: string };
  };
};

type PetEnvelope = { data: { pet: { id: string; status: PetStatus } } };
type PetsEnvelope = {
  data: { pets: Array<{ id: string; status: PetStatus }> };
};

type GrowthRecord = {
  id: string;
  petId: string;
  type: string;
  title: string;
  description: string | null;
  recordDate: string;
  nextReminder: string | null;
  location: string | null;
  note: string | null;
  completed: boolean;
  status: PetStatus;
  clientRequestId: string | null;
  templateKey: string | null;
  createdAt: string;
  updatedAt: string;
};

type GrowthRecordEnvelope = { data: { record: GrowthRecord } };
type GrowthRecordsEnvelope = { data: { records: GrowthRecord[] } };
type HandledExampleStatesEnvelope = {
  data: { handledTemplateKeys: string[] };
};

const uniqueSuffix = `${Date.now()}-${randomUUID().slice(0, 8)}`;
const password = 'GrowthRecord9';

describe('Growth Records API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const createdUserIds: string[] = [];
  let ownerToken = '';
  let otherToken = '';
  let ownerPetId = '';
  let ownerSecondPetId = '';
  let otherPetId = '';
  let createdRecordId = '';
  let memorialRecordId = '';
  const requestId = randomUUID();
  const ownerEmail = `growth-owner-${uniqueSuffix}@example.test`;
  const otherEmail = `growth-other-${uniqueSuffix}@example.test`;

  const authenticated = (token: string) => ({
    delete: (path: string) =>
      request(app.getHttpServer())
        .delete(path)
        .set('Authorization', `Bearer ${token}`),
    get: (path: string) =>
      request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token}`),
    patch: (path: string) =>
      request(app.getHttpServer())
        .patch(path)
        .set('Authorization', `Bearer ${token}`),
    post: (path: string) =>
      request(app.getHttpServer())
        .post(path)
        .set('Authorization', `Bearer ${token}`),
  });

  const createPet = async (token: string, name: string) => {
    const response = await authenticated(token)
      .post('/api/pets')
      .send({
        name,
        species: 'cat',
        status: PetStatus.living,
      })
      .expect(201);
    return (response.body as PetEnvelope).data.pet.id;
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    const ownerRegistration = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: ownerEmail,
        name: `Owner-${uniqueSuffix}`,
        password,
      })
      .expect(201);
    const owner = (ownerRegistration.body as AuthEnvelope).data;
    createdUserIds.push(owner.user.id);

    const otherRegistration = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: otherEmail,
        name: `Other-${uniqueSuffix}`,
        password,
      })
      .expect(201);
    const other = (otherRegistration.body as AuthEnvelope).data;
    createdUserIds.push(other.user.id);

    const ownerLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ownerEmail, password })
      .expect(201);
    const ownerLoginData = (ownerLogin.body as AuthEnvelope).data;
    expect(ownerLoginData.user.id).toBe(owner.user.id);
    ownerToken = ownerLoginData.accessToken;

    const otherLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: otherEmail, password })
      .expect(201);
    const otherLoginData = (otherLogin.body as AuthEnvelope).data;
    expect(otherLoginData.user.id).toBe(other.user.id);
    otherToken = otherLoginData.accessToken;

    ownerPetId = await createPet(ownerToken, `Owner Pet ${uniqueSuffix}`);
    ownerSecondPetId = await createPet(
      ownerToken,
      `Owner Other Pet ${uniqueSuffix}`,
    );
    otherPetId = await createPet(otherToken, `Other Pet ${uniqueSuffix}`);
  });

  afterAll(async () => {
    try {
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await app.close();
    }
  });

  it('rejects missing and invalid JWTs', async () => {
    await request(app.getHttpServer())
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(401);
    await authenticated('not-a-valid-jwt')
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/growth-records/example-states')
      .send({ petId: ownerPetId, templateKey: 'vaccine-default-example' })
      .expect(401);
  });

  it('returns empty records and handled example states for each selected owned pet', async () => {
    const ownerRecords = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect((ownerRecords.body as GrowthRecordsEnvelope).data.records).toEqual(
      [],
    );

    const otherOwnedPetRecords = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerSecondPetId}`)
      .expect(200);
    expect(
      (otherOwnedPetRecords.body as GrowthRecordsEnvelope).data.records,
    ).toEqual([]);

    const ownerExampleStates = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (ownerExampleStates.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual([]);

    const secondPetExampleStates = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerSecondPetId}`)
      .expect(200);
    expect(
      (secondPetExampleStates.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual([]);
  });

  it('upserts a handled example state without creating records or leaking to another pet', async () => {
    const firstHandled = await authenticated(ownerToken)
      .post('/api/growth-records/example-states')
      .send({
        petId: ownerPetId,
        templateKey: 'vaccine-default-example',
      })
      .expect(201);
    expect(
      (firstHandled.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual(['vaccine-default-example']);

    const refreshedState = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (refreshedState.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual(['vaccine-default-example']);

    const recordsAfterHandle = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (recordsAfterHandle.body as GrowthRecordsEnvelope).data.records,
    ).toEqual([]);

    await authenticated(ownerToken)
      .post('/api/growth-records/example-states')
      .send({
        petId: ownerPetId,
        templateKey: 'vaccine-default-example',
      })
      .expect(201);
    expect(
      await prisma.growthRecordExampleState.count({
        where: {
          petId: ownerPetId,
          templateKey: 'vaccine-default-example',
        },
      }),
    ).toBe(1);

    const secondPetState = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerSecondPetId}`)
      .expect(200);
    expect(
      (secondPetState.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual([]);
  });

  it('creates an idempotent record and preserves exact date-only values', async () => {
    const payload = {
      petId: ownerPetId,
      type: '驱虫',
      title: ' 年度驱虫 ',
      description: ' 年度健康检查 ',
      recordDate: '2024-02-29',
      nextReminder: '2025-02-28',
      location: ' 宠物医院 ',
      note: ' 一切顺利 ',
      completed: true,
      status: PetStatus.living,
      clientRequestId: requestId,
      templateKey: 'deworm-default-example',
    };
    const created = await authenticated(ownerToken)
      .post('/api/growth-records')
      .send(payload)
      .expect(201);
    const record = (created.body as GrowthRecordEnvelope).data.record;
    createdRecordId = record.id;

    expect(record).toEqual(
      expect.objectContaining({
        description: '年度健康检查',
        location: '宠物医院',
        nextReminder: '2025-02-28',
        note: '一切顺利',
        petId: ownerPetId,
        recordDate: '2024-02-29',
        templateKey: 'deworm-default-example',
        title: '年度驱虫',
        type: '驱虫',
      }),
    );
    expect(record).not.toHaveProperty('userId');
    expect(record).not.toHaveProperty('passwordHash');

    const repeated = await authenticated(ownerToken)
      .post('/api/growth-records')
      .send(payload)
      .expect(201);
    expect((repeated.body as GrowthRecordEnvelope).data.record.id).toBe(
      createdRecordId,
    );

    const records = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect((records.body as GrowthRecordsEnvelope).data.records).toHaveLength(
      1,
    );
    expect(
      (records.body as GrowthRecordsEnvelope).data.records[0].recordDate,
    ).toBe('2024-02-29');
    expect(
      (records.body as GrowthRecordsEnvelope).data.records[0].templateKey,
    ).toBe('deworm-default-example');

    const handledStatesAfterConversion = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (handledStatesAfterConversion.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual(
      expect.arrayContaining([
        'vaccine-default-example',
        'deworm-default-example',
      ]),
    );
    expect(
      await prisma.growthRecordExampleState.count({
        where: { petId: ownerPetId },
      }),
    ).toBe(2);
  });

  it('gets and updates an owned record, including clearing nextReminder', async () => {
    const detailed = await authenticated(ownerToken)
      .get(`/api/growth-records/${createdRecordId}`)
      .expect(200);
    expect((detailed.body as GrowthRecordEnvelope).data.record.id).toBe(
      createdRecordId,
    );
    expect(
      (detailed.body as GrowthRecordEnvelope).data.record.templateKey,
    ).toBe('deworm-default-example');

    const updated = await authenticated(ownerToken)
      .patch(`/api/growth-records/${createdRecordId}`)
      .send({
        completed: false,
        nextReminder: null,
        recordDate: '2024-03-01',
        title: '复查记录',
      })
      .expect(200);
    expect((updated.body as GrowthRecordEnvelope).data.record).toEqual(
      expect.objectContaining({
        completed: false,
        nextReminder: null,
        recordDate: '2024-03-01',
        templateKey: 'deworm-default-example',
        title: '复查记录',
      }),
    );

    const reloaded = await authenticated(ownerToken)
      .get(`/api/growth-records/${createdRecordId}`)
      .expect(200);
    expect(
      (reloaded.body as GrowthRecordEnvelope).data.record.templateKey,
    ).toBe('deworm-default-example');

    const handledStatesAfterUpdate = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (handledStatesAfterUpdate.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual(
      expect.arrayContaining([
        'vaccine-default-example',
        'deworm-default-example',
      ]),
    );
  });

  it('persists pet status and keeps two records for the same pet across status switches', async () => {
    const memorialRecord = await authenticated(ownerToken)
      .post('/api/growth-records')
      .send({
        petId: ownerPetId,
        type: '健康',
        title: '纪念健康记录',
        recordDate: '2024-03-02',
        status: PetStatus.memorial,
        clientRequestId: randomUUID(),
      })
      .expect(201);
    memorialRecordId = (memorialRecord.body as GrowthRecordEnvelope).data.record
      .id;
    expect(
      (memorialRecord.body as GrowthRecordEnvelope).data.record.templateKey,
    ).toBeNull();

    const switchedToMemorial = await authenticated(ownerToken)
      .patch(`/api/pets/${ownerPetId}`)
      .send({ status: PetStatus.memorial })
      .expect(200);
    expect((switchedToMemorial.body as PetEnvelope).data.pet.status).toBe(
      PetStatus.memorial,
    );

    const memorialPets = await authenticated(ownerToken)
      .get('/api/pets')
      .expect(200);
    expect(
      (memorialPets.body as PetsEnvelope).data.pets.find(
        (pet) => pet.id === ownerPetId,
      )?.status,
    ).toBe(PetStatus.memorial);

    const recordsInMemorial = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    const memorialRecords = (recordsInMemorial.body as GrowthRecordsEnvelope)
      .data.records;
    expect(memorialRecords).toHaveLength(2);
    expect(memorialRecords.map((record) => record.id)).toEqual(
      expect.arrayContaining([createdRecordId, memorialRecordId]),
    );
    expect(
      memorialRecords.map((record) => [record.id, record.templateKey]),
    ).toEqual(
      expect.arrayContaining([
        [createdRecordId, 'deworm-default-example'],
        [memorialRecordId, null],
      ]),
    );

    const memorialDetail = await authenticated(ownerToken)
      .get(`/api/growth-records/${memorialRecordId}`)
      .expect(200);
    expect(
      (memorialDetail.body as GrowthRecordEnvelope).data.record.templateKey,
    ).toBeNull();

    await authenticated(ownerToken)
      .patch(`/api/pets/${ownerPetId}`)
      .send({ status: PetStatus.living })
      .expect(200);
    const livingPets = await authenticated(ownerToken)
      .get('/api/pets')
      .expect(200);
    expect(
      (livingPets.body as PetsEnvelope).data.pets.find(
        (pet) => pet.id === ownerPetId,
      )?.status,
    ).toBe(PetStatus.living);

    const recordsAfterReturn = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (recordsAfterReturn.body as GrowthRecordsEnvelope).data.records,
    ).toHaveLength(2);
  });

  it('blocks cross-user record access and attempts to use another users pet', async () => {
    await authenticated(otherToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(404);
    await authenticated(otherToken)
      .get(`/api/growth-records/${createdRecordId}`)
      .expect(404);
    await authenticated(otherToken)
      .patch(`/api/growth-records/${createdRecordId}`)
      .send({ title: 'Unauthorized change' })
      .expect(404);
    await authenticated(otherToken)
      .delete(`/api/growth-records/${createdRecordId}`)
      .expect(404);
    await authenticated(otherToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(404);
    await authenticated(otherToken)
      .post('/api/growth-records/example-states')
      .send({
        petId: ownerPetId,
        templateKey: 'vaccine-default-example',
      })
      .expect(404);

    await authenticated(ownerToken)
      .post('/api/growth-records')
      .send({
        petId: otherPetId,
        type: '体检',
        title: 'Foreign pet record',
        recordDate: '2024-03-02',
        status: PetStatus.living,
        clientRequestId: randomUUID(),
      })
      .expect(404);
  });

  it('rejects invalid input and deletes only the owned record', async () => {
    await authenticated(ownerToken)
      .post('/api/growth-records')
      .send({
        petId: ownerPetId,
        type: '全部',
        title: ' ',
        recordDate: '2023-02-29',
        status: 'active',
        clientRequestId: 'not-a-uuid',
      })
      .expect(400);
    await authenticated(ownerToken).get('/api/growth-records').expect(400);
    await authenticated(ownerToken)
      .get('/api/growth-records/example-states')
      .expect(400);
    await authenticated(ownerToken)
      .post('/api/growth-records/example-states')
      .send({
        petId: ownerPetId,
        templateKey: 'unsupported-template',
      })
      .expect(400);
    await authenticated(ownerToken)
      .post('/api/growth-records/example-states')
      .send({ templateKey: 'vaccine-default-example' })
      .expect(400);
    await authenticated(ownerToken)
      .post('/api/growth-records')
      .send({
        petId: ownerPetId,
        type: '疫苗',
        title: 'Invalid template marker',
        recordDate: '2024-03-03',
        status: PetStatus.living,
        clientRequestId: randomUUID(),
        templateKey: 'unsupported-template',
      })
      .expect(400);
    await authenticated(ownerToken)
      .patch(`/api/growth-records/${createdRecordId}`)
      .send({ unknown: 'discarded' })
      .expect(400);

    await authenticated(ownerToken)
      .delete(`/api/growth-records/${createdRecordId}`)
      .expect(200);
    await authenticated(ownerToken)
      .get(`/api/growth-records/${createdRecordId}`)
      .expect(404);
    const afterFirstDelete = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (afterFirstDelete.body as GrowthRecordsEnvelope).data.records,
    ).toEqual([expect.objectContaining({ id: memorialRecordId })]);

    const statesAfterConvertedRecordDelete = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (statesAfterConvertedRecordDelete.body as HandledExampleStatesEnvelope)
        .data.handledTemplateKeys,
    ).toEqual(
      expect.arrayContaining([
        'vaccine-default-example',
        'deworm-default-example',
      ]),
    );

    await authenticated(ownerToken)
      .delete(`/api/growth-records/${memorialRecordId}`)
      .expect(200);
    const afterDelete = await authenticated(ownerToken)
      .get(`/api/growth-records?petId=${ownerPetId}`)
      .expect(200);
    expect((afterDelete.body as GrowthRecordsEnvelope).data.records).toEqual(
      [],
    );
    const statesAfterAllRecordDeletes = await authenticated(ownerToken)
      .get(`/api/growth-records/example-states?petId=${ownerPetId}`)
      .expect(200);
    expect(
      (statesAfterAllRecordDeletes.body as HandledExampleStatesEnvelope).data
        .handledTemplateKeys,
    ).toEqual(
      expect.arrayContaining([
        'vaccine-default-example',
        'deworm-default-example',
      ]),
    );
  });
});
