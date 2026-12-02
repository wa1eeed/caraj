import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BiddersService } from './bidders.service';

/** Auction-house bidder roster (AuctionBidders). Provider session. */
@ApiTags('auction-bidders')
@Controller('provider/auctions/bidders')
export class BiddersController {
  constructor(private readonly bidders: BiddersService) {}

  @Get()
  list() {
    return this.bidders.list();
  }

  @Get(':id/activity')
  activity(@Param('id') id: string) {
    return this.bidders.activity(id);
  }

  @Post(':id/block')
  block(@Param('id') id: string, @Body() body: { reason?: string }) {
    return this.bidders.setBlocked(id, true, body?.reason);
  }

  @Post(':id/unblock')
  unblock(@Param('id') id: string) {
    return this.bidders.setBlocked(id, false);
  }
}
