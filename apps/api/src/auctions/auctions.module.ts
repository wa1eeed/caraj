import { Module } from '@nestjs/common';
import { AuctionService } from './auction.service';
import { ListingRequestService } from './listing-request.service';
import { AuctionEventService } from './event.service';
import { SaleService } from './sale.service';
import { OwnershipService } from './ownership.service';
import { AuctionsController, ListingRequestsController, AuctionEventsController } from './auctions.controller';
import { SalesController } from './sales.controller';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [AuctionService, SaleService, OwnershipService, ListingRequestService, AuctionEventService],
  controllers: [AuctionsController, ListingRequestsController, AuctionEventsController, SalesController],
  exports: [AuctionService, SaleService, OwnershipService, ListingRequestService, AuctionEventService],
})
export class AuctionsModule {}
