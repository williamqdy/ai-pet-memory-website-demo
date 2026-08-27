import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { SafeUser } from '../users/users.service';
import { CreateGrowthRecordDto } from './dto/create-growth-record.dto';
import { HandleGrowthRecordExampleDto } from './dto/handle-growth-record-example.dto';
import { UpdateGrowthRecordDto } from './dto/update-growth-record.dto';
import { GrowthRecordsService } from './growth-records.service';

@UseGuards(JwtAuthGuard)
@Controller('growth-records')
export class GrowthRecordsController {
  constructor(private readonly growthRecordsService: GrowthRecordsService) {}

  @Get()
  async findAll(@CurrentUser() user: SafeUser, @Query('petId') petId?: string) {
    const normalizedPetId = petId?.trim();
    if (!normalizedPetId) {
      throw new BadRequestException('petId is required');
    }

    const records = await this.growthRecordsService.findAll(
      user.id,
      normalizedPetId,
    );
    return { data: { records } };
  }

  @Get('example-states')
  async findHandledExampleTemplateKeys(
    @CurrentUser() user: SafeUser,
    @Query('petId') petId?: string,
  ) {
    const normalizedPetId = petId?.trim();
    if (!normalizedPetId) {
      throw new BadRequestException('petId is required');
    }

    const handledTemplateKeys =
      await this.growthRecordsService.findHandledExampleTemplateKeys(
        user.id,
        normalizedPetId,
      );
    return { data: { handledTemplateKeys } };
  }

  @Post('example-states')
  async handleExample(
    @CurrentUser() user: SafeUser,
    @Body() dto: HandleGrowthRecordExampleDto,
  ) {
    const templateKey = await this.growthRecordsService.handleExample(
      user.id,
      dto.petId,
      dto.templateKey,
    );
    return { data: { handledTemplateKeys: [templateKey] } };
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Body() dto: CreateGrowthRecordDto,
  ) {
    const record = await this.growthRecordsService.create(user.id, dto);
    return { data: { record }, message: 'Growth record created successfully' };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: SafeUser, @Param('id') id: string) {
    const record = await this.growthRecordsService.findOne(user.id, id);
    return { data: { record } };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SafeUser,
    @Param('id') id: string,
    @Body() dto: UpdateGrowthRecordDto,
  ) {
    const record = await this.growthRecordsService.update(user.id, id, dto);
    return { data: { record }, message: 'Growth record updated successfully' };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: SafeUser, @Param('id') id: string) {
    const data = await this.growthRecordsService.remove(user.id, id);
    return { data, message: 'Growth record deleted successfully' };
  }
}
