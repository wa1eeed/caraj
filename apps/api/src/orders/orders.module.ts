import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { OrdersController, AdminOrdersController } from './orders.controller';

@Module({
  providers: [OrdersService, OrderBookingService, OrderWorkflowService],
  controllers: [OrdersController, AdminOrdersController],
  exports: [OrdersService, OrderBookingService, OrderWorkflowService],
})
export class OrdersModule {}
