import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuctionService } from './auction.service';
import { ListingRequestService, type CreateRequestInput, type PublishInput } from './listing-request.service';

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

/** Auction lot sourcing (wf-09): the individual/company requests, the house reviews. */
@ApiTags('listing-requests')
@Controller()
export class ListingRequestsController {
  constructor(private readonly listings: ListingRequestService) {}

  // seller side (individual app / company) — user session
  @Post('auctions/requests')
  create(@Body() body: CreateRequestInput) {
    return this.listings.createRequest(body);
  }

  // auction-house side
  @Get('provider/auctions/requests')
  requests() {
    return this.listings.requests();
  }

  @Post('provider/auctions/requests/:code/inspect')
  inspect(@Param('code') code: string, @Body() body: { when?: string }) {
    return this.listings.bookInspection(code, body?.when);
  }

  @Post('provider/auctions/requests/:code/more-photos')
  morePhotos(@Param('code') code: string) {
    return this.listings.requestMorePhotos(code);
  }

  @Post('provider/auctions/requests/:code/accept')
  accept(@Param('code') code: string) {
    return this.listings.accept(code);
  }

  @Post('provider/auctions/requests/:code/decline')
  decline(@Param('code') code: string, @Body() body: { reason: string }) {
    return this.listings.decline(code, body.reason);
  }

  @Post('provider/auctions/requests/:code/publish')
  publish(@Param('code') code: string, @Body() body: PublishInput) {
    return this.listings.publish(code, body);
  }
}
