import { ConflictException, NotFoundException } from '@nestjs/common';
import { PetStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AlbumService } from './album.service';

describe('AlbumService', () => {
  const pet = { id: 'pet-1' };
  const upload = { id: 'upload-1' };
  const photo = {
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
    createdAt: new Date('2024-01-02T00:00:00.000Z'),
    date: new Date('2024-01-02T00:00:00.000Z'),
    id: 'album-1',
    note: null,
    petId: pet.id,
    status: PetStatus.living,
    updatedAt: new Date('2024-01-02T00:00:00.000Z'),
    uploadedFile: { url: 'http://localhost:3000/uploads/photo.jpg' },
    uploadedFileId: upload.id,
  };

  const makePrisma = () => {
    const prisma = {
      pet: { findFirst: jest.fn().mockResolvedValue(pet) },
      uploadedFile: { findFirst: jest.fn().mockResolvedValue(upload) },
      albumPhoto: {
        create: jest.fn().mockResolvedValue(photo),
        delete: jest.fn().mockResolvedValue(photo),
        findFirst: jest.fn().mockResolvedValue(photo),
        findMany: jest.fn().mockResolvedValue([photo]),
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(null),
        update: jest.fn().mockResolvedValue(photo),
      },
    };
    return prisma;
  };

  it('creates an album photo only with an upload owned by the same user and pet', async () => {
    const prisma = makePrisma();
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-1', pet.id, {
        clientRequestId: photo.clientRequestId,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: upload.id,
      }),
    ).resolves.toMatchObject({
      id: photo.id,
      imageUrl: photo.uploadedFile.url,
    });
    expect(prisma.uploadedFile.findFirst).toHaveBeenCalledWith({
      where: { id: upload.id, petId: pet.id, userId: 'user-1' },
      select: { id: true },
    });
  });

  it('returns the prior record for a repeated client request before touching uploads', async () => {
    const prisma = makePrisma();
    prisma.albumPhoto.findUnique.mockReset().mockResolvedValue(photo);
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-1', pet.id, {
        clientRequestId: photo.clientRequestId,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: upload.id,
      }),
    ).resolves.toMatchObject({ id: photo.id });
    expect(prisma.uploadedFile.findFirst).not.toHaveBeenCalled();
  });

  it('returns the record created by a concurrent request after a unique conflict', async () => {
    const prisma = makePrisma();
    prisma.albumPhoto.findUnique
      .mockReset()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(photo);
    prisma.albumPhoto.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Duplicate album request', {
        clientVersion: 'test',
        code: 'P2002',
      }),
    );
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-1', pet.id, {
        clientRequestId: photo.clientRequestId,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: upload.id,
      }),
    ).resolves.toMatchObject({ id: photo.id });
    expect(prisma.albumPhoto.create).toHaveBeenCalledTimes(1);
  });

  it('rejects a missing, foreign, or wrong-pet upload', async () => {
    const prisma = makePrisma();
    prisma.uploadedFile.findFirst.mockResolvedValue(null);
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-2', pet.id, {
        clientRequestId: photo.clientRequestId,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: 'foreign-upload',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects reuse of an upload by a second album photo', async () => {
    const prisma = makePrisma();
    prisma.albumPhoto.findUnique
      .mockReset()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: photo.id });
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-1', pet.id, {
        clientRequestId: photo.clientRequestId,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: upload.id,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not expose storage metadata when listing and scopes the pet first', async () => {
    const prisma = makePrisma();
    const service = new AlbumService(prisma as unknown as PrismaService);

    await expect(service.findAll('user-1', pet.id)).resolves.toEqual([
      expect.objectContaining({ imageUrl: photo.uploadedFile.url }),
    ]);
    expect(prisma.albumPhoto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        where: { petId: pet.id },
      }),
    );
  });
});
