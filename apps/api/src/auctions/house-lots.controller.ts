import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HouseLotsService } from './house-lots.service';

interface InspectionSection { status: 'ok' | 'note' | 'defect'; note?: string }

/** Auction-house lot management (AuctionLots list + AuctionLot file). Provider session. */
@ApiTags('auction-lots')
@Controller('provider/auctions/lots')
export class HouseLotsController {
  constructor(private readonly lots: HouseLotsService) {}

  @Get()
  list() {
    return this.lots.lots();
  }

  @Get(':code')
  lot(@Param('code') code: string) {
    return this.lots.lot(code);
  }

  @Post(':code/inspection')
  saveInspection(@Param('code') code: string, @Body() body: { sections: Record<string, InspectionSection>; inspector?: string }) {
    return this.lots.saveInspection(code, body.sections, body.inspector);
  }

  @Post(':code/publish')
  publish(@Param('code') code: string, @Body() body: { eventId: string }) {
    return this.lots.publish(code, body.eventId);
  }

  @Post(':code/unpublish')
  unpublish(@Param('code') code: string) {
    return this.lots.unpublish(code);
  }
}
