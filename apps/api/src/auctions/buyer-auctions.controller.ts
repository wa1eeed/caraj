import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BuyerAuctionsService } from './buyer-auctions.service';

/** The individual's auction hub (AppMyAuctions) + the watch toggle. Buyer session. */
@ApiTags('my-auctions')
@Controller('auctions/mine')
export class BuyerAuctionsController {
  constructor(private readonly buyer: BuyerAuctionsService) {}

  @Get()
  mine() {
    return this.buyer.mine();
  }

  @Get('watching/:code')
  isWatching(@Param('code') code: string) {
    return this.buyer.isWatching(code);
  }

  @Post('watch/:code')
  watch(@Param('code') code: string) {
    return this.buyer.watch(code);
  }

  @Delete('watch/:code')
  unwatch(@Param('code') code: string) {
    return this.buyer.unwatch(code);
  }
}
