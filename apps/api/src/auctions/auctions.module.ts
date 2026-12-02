import { Module } from '@nestjs/common';
import { AuctionService } from './auction.service';
import { ListingRequestService } from './listing-request.service';
import { SaleService } from './sale.service';
import { OwnershipService } from './ownership.service';
import { AuctionsController, ListingRequestsController } from './auctions.controller';
import { SalesController } from './sales.controller';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [AuctionService, SaleService, OwnershipService, ListingRequestService],
  controllers: [AuctionsController, ListingRequestsController, SalesController],
  exports: [AuctionService, SaleService, OwnershipService, ListingRequestService],
})
export class AuctionsModule {}
