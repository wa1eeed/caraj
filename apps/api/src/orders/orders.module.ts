import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderBookingService } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { DriverService } from './driver.service';
import { HandoverService } from './handover.service';
import { CustomerOrderService } from './customer.service';
import { ProviderCustomerService } from './provider-customer.service';
import { ManualOrderService } from './manual-order.service';
import { FleetService } from './fleet.service';
import { OrdersController, AdminOrdersController, ProviderCustomersController, ManualOrdersController, FleetController, DriverOnboardingController } from './orders.controller';
import { DriverController, CertificatesController } from './driver.controller';
import { MoneyModule } from '../money/money.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [MoneyModule, NotificationsModule],
  providers: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService, CustomerOrderService, ProviderCustomerService, ManualOrderService, FleetService],
  controllers: [OrdersController, AdminOrdersController, ProviderCustomersController, ManualOrdersController, FleetController, DriverOnboardingController, DriverController, CertificatesController],
  exports: [OrdersService, OrderBookingService, OrderWorkflowService, DriverService, HandoverService, CustomerOrderService, ProviderCustomerService, ManualOrderService, FleetService],
})
export class OrdersModule {}
