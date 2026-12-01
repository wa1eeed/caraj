import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { PlatformGuard } from '../tenancy/guards';

/** Orders read (wf-04). Powers ClientOrders, AppOrders, TransportOrders,
 *  AdminOrders and the order-detail screens. RLS scopes rows to the viewer. */
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.list(service);
  }

  @Get(':code')
  detail(@Param('code') code: string) {
    return this.orders.detail(code);
  }
}

/** Platform-wide order view (AdminOrders). */
@ApiTags('admin-orders')
@UseGuards(PlatformGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.adminList(service);
  }

  @Get(':code')
  detail(@Param('code') code: string) {
    return this.orders.adminDetail(code);
  }
}
