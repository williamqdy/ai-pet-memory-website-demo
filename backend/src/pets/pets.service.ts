import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PetStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePetDto } from './dto/create-pet.dto';
import { UpdatePetDto } from './dto/update-pet.dto';

type DateField = 'birthday' | 'arrivalDate' | 'memorialDate';
type PetWritableData = Pick<
  Prisma.PetUncheckedUpdateInput,
  | 'name'
  | 'species'
  | 'breed'
  | 'gender'
  | 'birthday'
  | 'arrivalDate'
  | 'memorialDate'
  | 'status'
  | 'avatarUrl'
>;

@Injectable()
export class PetsService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreatePetDto) {
    return this.prisma.pet.create({
      data: {
        ...this.toPetData(dto),
        status: dto.status || PetStatus.living,
        userId,
      } as Prisma.PetUncheckedCreateInput,
    });
  }

  findAll(userId: string) {
    return this.prisma.pet.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const pet = await this.prisma.pet.findFirst({
      where: { id, userId },
    });

    if (!pet) {
      throw new NotFoundException('Pet not found');
    }

    return pet;
  }

  async update(userId: string, id: string, dto: UpdatePetDto) {
    await this.findOne(userId, id);

    return this.prisma.pet.update({
      where: { id },
      data: this.toPetData(dto),
    });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.pet.delete({
      where: { id },
    });

    return { id };
  }

  private toPetData(dto: CreatePetDto | UpdatePetDto): PetWritableData {
    this.assertRequiredFieldsAreNotNull(dto);

    const data: PetWritableData = {};

    this.assignIfPresent(data, dto, 'name');
    this.assignIfPresent(data, dto, 'species');
    this.assignIfPresent(data, dto, 'breed');
    this.assignIfPresent(data, dto, 'gender');
    this.assignIfPresent(data, dto, 'status');
    this.assignIfPresent(data, dto, 'avatarUrl');
    this.assignDateIfPresent(data, dto, 'birthday');
    this.assignDateIfPresent(data, dto, 'arrivalDate');
    this.assignDateIfPresent(data, dto, 'memorialDate');

    return data;
  }

  private assignIfPresent<T extends keyof PetWritableData>(
    data: PetWritableData,
    dto: CreatePetDto | UpdatePetDto,
    field: T,
  ) {
    if (Object.prototype.hasOwnProperty.call(dto, field)) {
      data[field] = dto[field as keyof typeof dto] as PetWritableData[T];
    }
  }

  private assignDateIfPresent(
    data: PetWritableData,
    dto: CreatePetDto | UpdatePetDto,
    field: DateField,
  ) {
    if (!Object.prototype.hasOwnProperty.call(dto, field)) {
      return;
    }

    const value = dto[field];
    if (value === undefined) {
      return;
    }

    data[field] = value === null ? null : new Date(value);
  }

  private assertRequiredFieldsAreNotNull(dto: CreatePetDto | UpdatePetDto) {
    const requiredFields = ['name', 'species', 'status'] as const;

    for (const field of requiredFields) {
      if (
        Object.prototype.hasOwnProperty.call(dto, field) &&
        dto[field] === null
      ) {
        throw new BadRequestException(`${field} cannot be null`);
      }
    }
  }
}
