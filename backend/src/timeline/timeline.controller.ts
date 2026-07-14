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
import { CreateTimelineEventDto } from './dto/create-timeline-event.dto';
import { UpdateTimelineEventDto } from './dto/update-timeline-event.dto';
import { TimelineService } from './timeline.service';

@UseGuards(JwtAuthGuard)
@Controller('pets/:petId/timeline-events')
export class TimelineController {
  constructor(private readonly timelineService: TimelineService) {}

  @Get()
  async findAll(@CurrentUser() user: SafeUser, @Param('petId') petId: string) {
    const events = await this.timelineService.findAll(user.id, petId);
    return { data: { events } };
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Body() dto: CreateTimelineEventDto,
  ) {
    const event = await this.timelineService.create(user.id, petId, dto);
    return { data: { event }, message: 'Timeline event created successfully' };
  }

  @Post('seed-demo')
  async seedDemo(@CurrentUser() user: SafeUser, @Param('petId') petId: string) {
    const events = await this.timelineService.seedDemo(user.id, petId);
    return { data: { events } };
  }

  @Patch(':eventId')
  async update(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Param('eventId') eventId: string,
    @Body() dto: UpdateTimelineEventDto,
  ) {
    const event = await this.timelineService.update(
      user.id,
      petId,
      eventId,
      dto,
    );
    return { data: { event }, message: 'Timeline event updated successfully' };
  }

  @Delete(':eventId')
  async remove(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Param('eventId') eventId: string,
  ) {
    const data = await this.timelineService.remove(user.id, petId, eventId);
    return { data, message: 'Timeline event deleted successfully' };
  }
}
