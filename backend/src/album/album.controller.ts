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
import { AlbumService } from './album.service';
import { CreateAlbumPhotoDto } from './dto/create-album-photo.dto';
import { UpdateAlbumPhotoDto } from './dto/update-album-photo.dto';

@UseGuards(JwtAuthGuard)
@Controller('pets/:petId/album-photos')
export class AlbumController {
  constructor(private readonly albumService: AlbumService) {}

  @Get()
  async findAll(@CurrentUser() user: SafeUser, @Param('petId') petId: string) {
    const photos = await this.albumService.findAll(user.id, petId);
    return { data: { photos } };
  }

  @Get(':photoId')
  async findOne(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Param('photoId') photoId: string,
  ) {
    const photo = await this.albumService.findOne(user.id, petId, photoId);
    return { data: { photo } };
  }

  @Post()
  async create(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Body() dto: CreateAlbumPhotoDto,
  ) {
    const photo = await this.albumService.create(user.id, petId, dto);
    return { data: { photo }, message: 'Album photo created successfully' };
  }

  @Patch(':photoId')
  async update(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Param('photoId') photoId: string,
    @Body() dto: UpdateAlbumPhotoDto,
  ) {
    const photo = await this.albumService.update(user.id, petId, photoId, dto);
    return { data: { photo }, message: 'Album photo updated successfully' };
  }

  @Delete(':photoId')
  async remove(
    @CurrentUser() user: SafeUser,
    @Param('petId') petId: string,
    @Param('photoId') photoId: string,
  ) {
    const data = await this.albumService.remove(user.id, petId, photoId);
    return { data, message: 'Album photo deleted successfully' };
  }
}
