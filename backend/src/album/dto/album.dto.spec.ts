import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PetStatus } from '@prisma/client';
import { CreateAlbumPhotoDto } from './create-album-photo.dto';
import { UpdateAlbumPhotoDto } from './update-album-photo.dto';

describe('Album photo DTOs', () => {
  const validInput = {
    clientRequestId: 'ef710538-3afa-4da0-bdf1-67b7014f29de',
    date: '2024-02-29',
    note: '  温暖瞬间  ',
    status: PetStatus.living,
    uploadedFileId: 'upload-1',
  };

  it('normalizes a valid create request', async () => {
    const dto = plainToInstance(CreateAlbumPhotoDto, validInput);
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.note).toBe('温暖瞬间');
  });

  it('rejects impossible dates, oversized notes, and invalid request IDs', async () => {
    const dto = plainToInstance(CreateAlbumPhotoDto, {
      ...validInput,
      clientRequestId: 'retry-1',
      date: '2023-02-29',
      note: '这是一段超过二十个字的照片简介，用来确保接口不会接受超过界面限制的内容。',
    });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['clientRequestId', 'date', 'note']),
    );
  });

  it('allows a nullable note but rejects null required update fields', async () => {
    const nullableNote = plainToInstance(UpdateAlbumPhotoDto, { note: '  ' });
    await expect(validate(nullableNote)).resolves.toHaveLength(0);
    expect(nullableNote.note).toBeNull();

    const invalid = plainToInstance(UpdateAlbumPhotoDto, {
      date: null,
      status: null,
    });
    const errors = await validate(invalid);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['date', 'status']),
    );
  });
});
