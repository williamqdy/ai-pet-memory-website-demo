import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PetStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateTimelineEventDto } from './dto/update-timeline-event.dto';
import { TimelineService } from './timeline.service';

describe('TimelineService', () => {
  const pet = { id: 'pet-1', species: 'cat' };
  const upload = { id: 'upload-1', url: 'http://localhost/uploads/photo.jpg' };
  const event = {
    id: 'event-1',
    petId: pet.id,
    title: '第一次回家',
    date: new Date('2024-01-02T00:00:00.000Z'),
    note: null,
    status: PetStatus.living,
    imageUrl: upload.url,
    uploadedFileId: upload.id,
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
  };

  const makePrisma = () => {
    const transaction = {
      pet: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      timelineEvent: { createMany: jest.fn().mockResolvedValue({ count: 8 }) },
    };
    const prisma = {
      pet: { findFirst: jest.fn().mockResolvedValue(pet) },
      uploadedFile: { findFirst: jest.fn().mockResolvedValue(upload) },
      timelineEvent: {
        create: jest.fn().mockResolvedValue(event),
        delete: jest.fn().mockResolvedValue(event),
        findFirst: jest.fn().mockResolvedValue(event),
        findMany: jest.fn().mockResolvedValue([event]),
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue(event),
      },
      $transaction: jest.fn(
        async (callback: (client: typeof transaction) => Promise<void>) =>
          callback(transaction),
      ),
    };

    return { prisma, transaction };
  };

  it('lists only after verifying pet ownership and uses stable ordering', async () => {
    const { prisma } = makePrisma();
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(service.findAll('user-1', pet.id)).resolves.toEqual([event]);
    expect(prisma.pet.findFirst).toHaveBeenCalledWith({
      where: { id: pet.id, userId: 'user-1' },
      select: { id: true, species: true },
    });
    expect(prisma.timelineEvent.findMany).toHaveBeenCalledWith({
      where: { petId: pet.id },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  });

  it('returns the existing row for an idempotent repeated create', async () => {
    const { prisma } = makePrisma();
    prisma.timelineEvent.findUnique.mockResolvedValue(event);
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-1', pet.id, {
        title: event.title,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: upload.id,
        clientRequestId: event.clientRequestId,
      }),
    ).resolves.toEqual(event);
    expect(prisma.timelineEvent.create).not.toHaveBeenCalled();
    expect(prisma.uploadedFile.findFirst).not.toHaveBeenCalled();
  });

  it('creates from an upload owned by the same user and pet', async () => {
    const { prisma } = makePrisma();
    const service = new TimelineService(prisma as unknown as PrismaService);

    await service.create('user-1', pet.id, {
      title: event.title,
      date: '2024-01-02',
      note: '',
      status: PetStatus.living,
      uploadedFileId: upload.id,
      clientRequestId: event.clientRequestId,
    });

    expect(prisma.uploadedFile.findFirst).toHaveBeenCalledWith({
      where: { id: upload.id, userId: 'user-1', petId: pet.id },
      select: { id: true, url: true },
    });
    expect(prisma.timelineEvent.create).toHaveBeenCalledWith({
      // Jest asymmetric matchers are typed as any by @types/jest.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      data: expect.objectContaining({
        date: new Date('2024-01-02T00:00:00.000Z'),
        imageUrl: upload.url,
        note: '',
        petId: pet.id,
        uploadedFileId: upload.id,
      }),
    });
  });

  it('rejects a foreign, missing, or wrong-pet upload as not found', async () => {
    const { prisma } = makePrisma();
    prisma.uploadedFile.findFirst.mockResolvedValue(null);
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(
      service.create('user-2', pet.id, {
        title: event.title,
        date: '2024-01-02',
        status: PetStatus.living,
        uploadedFileId: 'foreign-upload',
        clientRequestId: event.clientRequestId,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an empty update and scopes event lookup by pet id', async () => {
    const { prisma } = makePrisma();
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(
      service.update('user-1', pet.id, event.id, {}),
    ).rejects.toBeInstanceOf(BadRequestException);

    const unknownOnlyDto = Object.assign(new UpdateTimelineEventDto(), {
      ignored: 'value',
    });
    await expect(
      service.update('user-1', pet.id, event.id, unknownOnlyDto),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.timelineEvent.findFirst.mockResolvedValue(null);
    await expect(
      service.update('user-1', pet.id, 'foreign-event', { title: '修改' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.timelineEvent.findFirst).toHaveBeenCalledWith({
      where: { id: 'foreign-event', petId: pet.id },
    });
  });

  it('deletes only an event found under the owned pet', async () => {
    const { prisma } = makePrisma();
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(service.remove('user-1', pet.id, event.id)).resolves.toEqual({
      id: event.id,
    });
    expect(prisma.timelineEvent.delete).toHaveBeenCalledWith({
      where: { id: event.id },
    });
  });

  it('seeds once and does not recreate deleted demo events later', async () => {
    const { prisma, transaction } = makePrisma();
    transaction.pet.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const service = new TimelineService(prisma as unknown as PrismaService);

    await service.seedDemo('user-1', pet.id);
    await service.seedDemo('user-1', pet.id);

    expect(transaction.timelineEvent.createMany).toHaveBeenCalledTimes(1);
    expect(transaction.timelineEvent.createMany).toHaveBeenCalledWith({
      // Jest asymmetric matchers are typed as any by @types/jest.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      data: expect.arrayContaining([
        expect.objectContaining({ petId: pet.id, status: PetStatus.living }),
        expect.objectContaining({ petId: pet.id, status: PetStatus.memorial }),
      ]),
      skipDuplicates: true,
    });
  });

  it('returns not found when the pet is not owned by the user', async () => {
    const { prisma } = makePrisma();
    prisma.pet.findFirst.mockResolvedValue(null);
    const service = new TimelineService(prisma as unknown as PrismaService);

    await expect(service.findAll('other-user', pet.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.timelineEvent.findMany).not.toHaveBeenCalled();
  });
});
