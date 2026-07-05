import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { SafeUser } from '../users/users.service';
import { CreatePetDto } from './dto/create-pet.dto';
import { UpdatePetDto } from './dto/update-pet.dto';
import { PetsService } from './pets.service';

@UseGuards(JwtAuthGuard)
@Controller('pets')
export class PetsController {
  constructor(private readonly petsService: PetsService) {}

  @Post()
  async create(@CurrentUser() user: SafeUser, @Body() dto: CreatePetDto) {
    const pet = await this.petsService.create(user.id, dto);

    return {
      data: { pet },
      message: 'Pet created successfully',
    };
  }

  @Get()
  async findAll(@CurrentUser() user: SafeUser) {
    const pets = await this.petsService.findAll(user.id);

    return {
      data: { pets },
    };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: SafeUser, @Param('id') id: string) {
    const pet = await this.petsService.findOne(user.id, id);

    return {
      data: { pet },
    };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SafeUser,
    @Param('id') id: string,
    @Body() dto: UpdatePetDto,
  ) {
    const pet = await this.petsService.update(user.id, id, dto);

    return {
      data: { pet },
      message: 'Pet updated successfully',
    };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: SafeUser, @Param('id') id: string) {
    const data = await this.petsService.remove(user.id, id);

    return {
      data,
      message: 'Pet deleted successfully',
    };
  }
}
