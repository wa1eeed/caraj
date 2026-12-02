import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { DriverService } from './driver.service';
import { HandoverService } from './handover.service';
import { CustomerOrderService } from './customer.service';
import { OrdersController, AdminOrdersController } from './orders.controller';
import { DriverController, CertificatesController } from './driver.controller';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService, CustomerOrderService],
  controllers: [OrdersController, AdminOrdersController, DriverController, CertificatesController],
  exports: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService, CustomerOrderService],
})
export class OrdersModule {}
