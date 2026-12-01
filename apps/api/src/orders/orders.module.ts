import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { DriverService } from './driver.service';
import { HandoverService } from './handover.service';
import { OrdersController, AdminOrdersController } from './orders.controller';
import { DriverController, CertificatesController } from './driver.controller';

@Module({
  providers: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService],
  controllers: [OrdersController, AdminOrdersController, DriverController, CertificatesController],
  exports: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService],
})
export class OrdersModule {}
