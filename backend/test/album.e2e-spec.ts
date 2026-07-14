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
import { AlbumModule } from '../src/album/album.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { PrismaService } from '../src/prisma/prisma.service';

type TestPet = {
  id: string;
  userId: string;
};

type TestUpload = {
  id: string;
  petId: string;
  url: string;
  userId: string;
};

type TestAlbumPhoto = {
  clientRequestId: string | null;
  createdAt: Date;
  date: Date;
  id: string;
  note: string | null;
  petId: string;
  status: PetStatus;
  updatedAt: Date;
  uploadedFile: { url: string };
  uploadedFileId: string;
};

type AlbumPhotoResponse = Omit<
  TestAlbumPhoto,
  'createdAt' | 'date' | 'updatedAt' | 'uploadedFile'
> & {
  createdAt: string;
  date: string;
  imageUrl: string;
  updatedAt: string;
};

type AlbumPhotoEnvelope = { data: { photo: AlbumPhotoResponse } };
type AlbumPhotosEnvelope = { data: { photos: AlbumPhotoResponse[] } };

const users = {
  'user-1': {
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    email: 'owner@example.com',
    id: 'user-1',
    name: 'Owner',
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
  },
  'user-2': {
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    email: 'other@example.com',
    id: 'user-2',
    name: 'Other',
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
    { id: 'pet-1', userId: 'user-1' },
    { id: 'pet-2', userId: 'user-2' },
    { id: 'pet-3', userId: 'user-1' },
  ];
  const uploads: TestUpload[] = [
    {
      id: 'upload-1',
      petId: 'pet-1',
      url: '/uploads/owner-one.webp',
      userId: 'user-1',
    },
    {
      id: 'upload-2',
      petId: 'pet-1',
      url: '/uploads/owner-two.webp',
      userId: 'user-1',
    },
    {
      id: 'upload-3',
      petId: 'pet-2',
      url: '/uploads/foreign.webp',
      userId: 'user-2',
    },
    {
      id: 'upload-4',
      petId: 'pet-3',
      url: '/uploads/wrong-pet.webp',
      userId: 'user-1',
    },
  ];
  const photos: TestAlbumPhoto[] = [];
  let nextId = 1;

  const createPhoto = (data: {
    clientRequestId?: string | null;
    date: Date;
    note?: string | null;
    petId: string;
    status: PetStatus;
    uploadedFileId: string;
  }) => {
    const upload = uploads.find(
      (candidate) => candidate.id === data.uploadedFileId,
    );
    if (!upload) throw new Error('Missing upload');

    const now = new Date(
      `2024-03-${String(nextId).padStart(2, '0')}T12:00:00.000Z`,
    );
    const photo: TestAlbumPhoto = {
      clientRequestId: data.clientRequestId ?? null,
      createdAt: now,
      date: data.date,
      id: `album-${nextId++}`,
      note: data.note ?? null,
      petId: data.petId,
      status: data.status,
      updatedAt: now,
      uploadedFile: { url: upload.url },
      uploadedFileId: data.uploadedFileId,
    };
    photos.push(photo);
    return photo;
  };

  const prisma = {
    albumPhoto: {
      create: jest.fn(({ data }: { data: Parameters<typeof createPhoto>[0] }) =>
        createPhoto(data),
      ),
      delete: jest.fn(({ where }: { where: { id: string } }) => {
        const index = photos.findIndex((photo) => photo.id === where.id);
        return photos.splice(index, 1)[0];
      }),
      findFirst: jest.fn(
        ({ where }: { where: { id: string; petId: string } }) =>
          photos.find(
            (photo) => photo.id === where.id && photo.petId === where.petId,
          ) ?? null,
      ),
      findMany: jest.fn(({ where }: { where: { petId: string } }) =>
        photos
          .filter((photo) => photo.petId === where.petId)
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
          where:
            | { uploadedFileId: string }
            | {
                petId_clientRequestId: {
                  clientRequestId: string;
                  petId: string;
                };
              };
        }) => {
          if ('uploadedFileId' in where) {
            return (
              photos.find(
                (photo) => photo.uploadedFileId === where.uploadedFileId,
              ) ?? null
            );
          }

          return (
            photos.find(
              (photo) =>
                photo.petId === where.petId_clientRequestId.petId &&
                photo.clientRequestId ===
                  where.petId_clientRequestId.clientRequestId,
            ) ?? null
          );
        },
      ),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<Pick<TestAlbumPhoto, 'date' | 'note' | 'status'>>;
        }) => {
          const photo = photos.find((candidate) => candidate.id === where.id);
          if (!photo) throw new Error('Missing photo');
          Object.assign(photo, data, {
            updatedAt: new Date('2024-04-01T12:00:00.000Z'),
          });
          return photo;
        },
      ),
    },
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
  };

  return { photos, prisma, uploads };
};

describe('Album API (e2e)', () => {
  let app: INestApplication<App>;
  let testState: ReturnType<typeof createPrismaDouble>;

  const validCreate = {
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
    date: '2024-02-29',
    note: ' 温暖瞬间 ',
    status: PetStatus.living,
    uploadedFileId: 'upload-1',
  };

  beforeEach(async () => {
    testState = createPrismaDouble();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AlbumModule],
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

  it('requires authentication on Album routes', async () => {
    await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .expect(401);
  });

  it('creates, refetches, retrieves, updates, and deletes a persisted photo', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    const createdBody = created.body as AlbumPhotoEnvelope;
    const photo = createdBody.data.photo;

    expect(photo).toEqual(
      expect.objectContaining({
        date: '2024-02-29T00:00:00.000Z',
        imageUrl: '/uploads/owner-one.webp',
        note: '温暖瞬间',
        petId: 'pet-1',
        uploadedFileId: 'upload-1',
      }),
    );
    expect(photo).not.toHaveProperty('uploadedFile');
    expect(photo).not.toHaveProperty('storageKey');

    const listed = await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect((listed.body as AlbumPhotosEnvelope).data.photos).toHaveLength(1);

    const detailed = await request(app.getHttpServer())
      .get(`/api/pets/pet-1/album-photos/${photo.id}`)
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect((detailed.body as AlbumPhotoEnvelope).data.photo.id).toBe(photo.id);

    const updated = await request(app.getHttpServer())
      .patch(`/api/pets/pet-1/album-photos/${photo.id}`)
      .set('Authorization', 'Bearer user-1')
      .send({ date: '2024-03-01', note: '', status: PetStatus.memorial })
      .expect(200);
    expect((updated.body as AlbumPhotoEnvelope).data.photo).toEqual(
      expect.objectContaining({
        date: '2024-03-01T00:00:00.000Z',
        note: null,
        status: PetStatus.memorial,
      }),
    );

    await request(app.getHttpServer())
      .delete(`/api/pets/pet-1/album-photos/${photo.id}`)
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect(
      testState.uploads.find((upload) => upload.id === 'upload-1'),
    ).toEqual(expect.objectContaining({ id: 'upload-1' }));

    const afterDelete = await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect((afterDelete.body as AlbumPhotosEnvelope).data.photos).toEqual([]);
  });

  it('returns an empty album and lists newest dates first after refetch', async () => {
    const empty = await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect((empty.body as AlbumPhotosEnvelope).data.photos).toEqual([]);

    await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send({
        ...validCreate,
        clientRequestId: '22b767de-082f-4e12-8ea6-77f0d75f6009',
        date: '2024-03-01',
        uploadedFileId: 'upload-2',
      })
      .expect(201);

    const refetched = await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .expect(200);
    expect(
      (refetched.body as AlbumPhotosEnvelope).data.photos.map(
        (photo) => photo.date,
      ),
    ).toEqual(['2024-03-01T00:00:00.000Z', '2024-02-29T00:00:00.000Z']);
  });

  it('is idempotent for a repeated client request and rejects reuse of its upload', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    const repeated = await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send(validCreate)
      .expect(201);
    expect((repeated.body as AlbumPhotoEnvelope).data.photo.id).toBe(
      (first.body as AlbumPhotoEnvelope).data.photo.id,
    );
    expect(testState.photos).toHaveLength(1);

    await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send({
        ...validCreate,
        clientRequestId: '22b767de-082f-4e12-8ea6-77f0d75f6009',
      })
      .expect(409);
  });

  it('hides foreign pets and rejects foreign, wrong-pet, and missing uploads', async () => {
    await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-2')
      .expect(404);

    for (const uploadedFileId of ['upload-3', 'upload-4', 'missing-upload']) {
      await request(app.getHttpServer())
        .post('/api/pets/pet-1/album-photos')
        .set('Authorization', 'Bearer user-1')
        .send({
          ...validCreate,
          clientRequestId:
            uploadedFileId === 'upload-3'
              ? '22b767de-082f-4e12-8ea6-77f0d75f6009'
              : uploadedFileId === 'upload-4'
                ? '817af01b-7fa9-4690-bd12-1a4f69b9c7a4'
                : '5061efa2-7c2a-41bf-9c22-426e13bf3d1f',
          uploadedFileId,
        })
        .expect(404);
    }
  });

  it('does not allow cross-pet photo reads, changes, or deletion', async () => {
    const foreignPhoto = testState.photos.push({
      clientRequestId: null,
      createdAt: new Date('2024-01-01T00:00:00.000Z'),
      date: new Date('2024-01-01T00:00:00.000Z'),
      id: 'pet-3-photo',
      note: null,
      petId: 'pet-3',
      status: PetStatus.living,
      updatedAt: new Date('2024-01-01T00:00:00.000Z'),
      uploadedFile: { url: '/uploads/wrong-pet.webp' },
      uploadedFileId: 'upload-4',
    });
    expect(foreignPhoto).toBe(1);

    await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos/pet-3-photo')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/album-photos/pet-3-photo')
      .set('Authorization', 'Bearer user-1')
      .send({ note: 'Cross-pet edit' })
      .expect(404);
    await request(app.getHttpServer())
      .delete('/api/pets/pet-1/album-photos/pet-3-photo')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
  });

  it('rejects invalid DTOs and returns 404 for missing records', async () => {
    await request(app.getHttpServer())
      .post('/api/pets/pet-1/album-photos')
      .set('Authorization', 'Bearer user-1')
      .send({
        ...validCreate,
        clientRequestId: 'not-a-uuid',
        date: '2023-02-29',
        note: '这是一段超过二十个字的照片简介，用来验证接口会拒绝超出界面限制的内容。',
        status: 'active',
        unknown: 'discarded',
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/album-photos/missing')
      .set('Authorization', 'Bearer user-1')
      .send({ unknown: 'discarded' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/pets/pet-1/album-photos/missing')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
    await request(app.getHttpServer())
      .patch('/api/pets/pet-1/album-photos/missing')
      .set('Authorization', 'Bearer user-1')
      .send({ note: 'Still missing' })
      .expect(404);
    await request(app.getHttpServer())
      .delete('/api/pets/pet-1/album-photos/missing')
      .set('Authorization', 'Bearer user-1')
      .expect(404);
  });
});
