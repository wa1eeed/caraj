import { Module } from '@nestjs/common';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OverviewService } from './overview.service';
import { PlatformGuard } from '../tenancy/guards';

/** AdminOverview platform dashboard (super-admin). */
@ApiTags('admin-overview')
@UseGuards(PlatformGuard)
@Controller('admin/overview')
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get()
  get() {
    return this.overview.overview();
  }
}

@Module({
  providers: [OverviewService],
  controllers: [OverviewController],
})
export class OverviewModule {}
