import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrdersController, AdminOrdersController } from './orders.controller';

@Module({
  providers: [OrdersService, OrderBookingService],
  controllers: [OrdersController, AdminOrdersController],
  exports: [OrdersService, OrderBookingService],
})
export class OrdersModule {}
