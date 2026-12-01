import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { DriverService } from './driver.service';
import { OrdersController, AdminOrdersController } from './orders.controller';
import { DriverController } from './driver.controller';

@Module({
  providers: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService],
  controllers: [OrdersController, AdminOrdersController, DriverController],
  exports: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService],
})
export class OrdersModule {}
