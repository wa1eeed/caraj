import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuctionService } from './auction.service';
import { ListingRequestService, type CreateRequestInput, type PublishInput } from './listing-request.service';
import { AuctionEventService, type CreateEventInput } from './event.service';
import { LiveConsoleService } from './live-console.service';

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

  @Get('bid-approvals')
  pendingApprovals() {
    return this.auctions.pendingApprovals();
  }

  @Post('bid-approvals/:bidId/decide')
  decideBid(@Param('bidId') bidId: string, @Body() body: { approve: boolean; note?: string }) {
    return this.auctions.decideBid(bidId, body.approve, body.note);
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

/** Auction event management + live operation (AuctionEvents/AuctionLive, wf-10). */
@ApiTags('auction-events')
@Controller('provider/auctions/events')
export class AuctionEventsController {
  constructor(private readonly ev: AuctionEventService) {}

  @Get()
  list() {
    return this.ev.events();
  }

  @Get('ready-lots')
  readyLots() {
    return this.ev.readyLots();
  }

  @Post()
  create(@Body() body: CreateEventInput) {
    return this.ev.create(body);
  }

  @Post(':id/attach')
  attach(@Param('id') id: string, @Body() body: { listingCode: string }) {
    return this.ev.attach(id, body.listingCode);
  }

  @Post(':id/open')
  open(@Param('id') id: string) {
    return this.ev.open(id);
  }

  @Post(':id/close')
  close(@Param('id') id: string) {
    return this.ev.close(id);
  }

  @Get(':id/results')
  results(@Param('id') id: string) {
    return this.ev.results(id);
  }
}

/** Live auction console (AuctionLive, wf-10 operation). */
@ApiTags('auction-live')
@Controller('provider/auctions/live')
export class AuctionLiveController {
  constructor(private readonly live: LiveConsoleService) {}

  @Get()
  board() {
    return this.live.board();
  }

  @Get('lots/:code/bids')
  bids(@Param('code') code: string) {
    return this.live.lotBids(code);
  }

  @Post('lots/:code/close')
  close(@Param('code') code: string) {
    return this.live.closeLot(code);
  }

  @Post('lots/:code/extend')
  extend(@Param('code') code: string, @Body() body: { seconds?: number }) {
    return this.live.extend(code, body?.seconds);
  }

  @Post('bids/:bidId/retract')
  retract(@Param('bidId') bidId: string, @Body() body: { reason: string }) {
    return this.live.retractBid(bidId, body.reason);
  }
}
