import { Module } from '@nestjs/common';
import { AuctionService } from './auction.service';
import { ListingRequestService } from './listing-request.service';
import { AuctionEventService } from './event.service';
import { SaleChainService } from './sale-chain.service';
import { LiveConsoleService } from './live-console.service';
import { AuctionOversightService } from './oversight.service';
import { HouseLotsService } from './house-lots.service';
import { BiddersService } from './bidders.service';
import { BuyerAuctionsService } from './buyer-auctions.service';
import { SaleService } from './sale.service';
import { OwnershipService } from './ownership.service';
import { AuctionsController, ListingRequestsController, AuctionEventsController, AuctionLiveController } from './auctions.controller';
import { AdminAuctionsController } from './admin-auctions.controller';
import { HouseLotsController } from './house-lots.controller';
import { BiddersController } from './bidders.controller';
import { BuyerAuctionsController } from './buyer-auctions.controller';
import { AfterSaleController } from './sales.controller';
import { SalesController } from './sales.controller';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [AuctionService, SaleService, OwnershipService, ListingRequestService, AuctionEventService, SaleChainService, LiveConsoleService, AuctionOversightService, HouseLotsService, BiddersService, BuyerAuctionsService],
  controllers: [AuctionsController, ListingRequestsController, AuctionEventsController, AuctionLiveController, SalesController, AfterSaleController, AdminAuctionsController, HouseLotsController, BiddersController, BuyerAuctionsController],
  exports: [AuctionService, SaleService, OwnershipService, ListingRequestService, AuctionEventService, SaleChainService, LiveConsoleService],
})
export class AuctionsModule {}
