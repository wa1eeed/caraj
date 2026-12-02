import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PlatformGuard } from '../tenancy/guards';
import { AuctionOversightService } from './oversight.service';

/** Platform oversight of auctions (AdminAuctions → رقابة المزادات): KPIs, every provider's
 *  events (with suspend/reactivate), and the defaults/disputes queue. Platform staff only. */
@ApiTags('admin-auctions')
@UseGuards(PlatformGuard)
@Controller('admin/auctions')
export class AdminAuctionsController {
  constructor(private readonly oversight: AuctionOversightService) {}

  @Get('kpis')
  kpis() {
    return this.oversight.kpis();
  }

  @Get('events')
  events() {
    return this.oversight.events();
  }

  @Post('events/:id/suspend')
  suspend(@Param('id') id: string, @Body() body: { reason?: string }) {
    return this.oversight.suspend(id, body?.reason);
  }

  @Post('events/:id/reactivate')
  reactivate(@Param('id') id: string, @Body() body: { reason?: string }) {
    return this.oversight.reactivate(id, body?.reason);
  }

  @Get('disputes')
  disputes() {
    return this.oversight.disputes();
  }
}
