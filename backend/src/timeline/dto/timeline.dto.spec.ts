import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PetStatus } from '@prisma/client';
import { CreateTimelineEventDto } from './create-timeline-event.dto';
import { UpdateTimelineEventDto } from './update-timeline-event.dto';

describe('CreateTimelineEventDto', () => {
  const validInput = {
    title: ' 第一次回家 ',
    date: '2024-02-29',
    note: '  ',
    status: PetStatus.living,
    uploadedFileId: 'upload-1',
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
  };

  it('trims text and normalizes a blank optional note', async () => {
    const dto = plainToInstance(CreateTimelineEventDto, validInput);
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.title).toBe('第一次回家');
    expect(dto.note).toBeNull();
  });

  it('allows a timeline event without an uploaded image', async () => {
    const dto = plainToInstance(CreateTimelineEventDto, {
      ...validInput,
      uploadedFileId: undefined,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.uploadedFileId).toBeUndefined();
  });

  it('rejects impossible calendar dates', async () => {
    const dto = plainToInstance(CreateTimelineEventDto, {
      ...validInput,
      date: '2023-02-29',
    });
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'date')).toBe(true);
  });

  it('rejects blank titles and non-v4 request ids', async () => {
    const dto = plainToInstance(CreateTimelineEventDto, {
      ...validInput,
      title: '   ',
      clientRequestId: 'retry-1',
    });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['title', 'clientRequestId']),
    );
  });
});

describe('UpdateTimelineEventDto', () => {
  it('rejects null for fields that cannot be cleared', async () => {
    const dto = plainToInstance(UpdateTimelineEventDto, {
      title: null,
      date: null,
      status: null,
      uploadedFileId: null,
    });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['title', 'date', 'status', 'uploadedFileId']),
    );
  });
});
