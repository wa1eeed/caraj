import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuctionService } from './auction.service';

/** Auctions (wf-09/10/11/12): events, lots, bidding. */
@ApiTags('auctions')
@Controller('auctions')
export class AuctionsController {
  constructor(private readonly auctions: AuctionService) {}

  @Get('events')
  events() {
    return this.auctions.events();
  }

  @Get('lots')
  lots(@Query('event') event?: string) {
    return this.auctions.lots(event);
  }

  @Get('my')
  my() {
    return this.auctions.myAuctions();
  }

  @Get('lots/:code')
  lot(@Param('code') code: string) {
    return this.auctions.lot(code);
  }

  @Post('lots/:code/bid')
  bid(@Param('code') code: string, @Body() body: { amountMinor: number }) {
    return this.auctions.bid(code, body.amountMinor);
  }
}
