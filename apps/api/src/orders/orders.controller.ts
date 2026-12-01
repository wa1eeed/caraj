import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { OrderBookingService, type QuoteInput, type CreateOrderInput } from './booking.service';
import { PlatformGuard } from '../tenancy/guards';

/** Orders read + booking (wf-04). Powers ClientOrders, AppOrders, TransportOrders,
 *  AdminOrders, the order-detail screens and ClientRequest/AppTransport. */
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly booking: OrderBookingService,
  ) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.list(service);
  }

  @Post('quote')
  quote(@Body() body: QuoteInput) {
    return this.booking.quote(body);
  }

  @Post()
  create(@Body() body: CreateOrderInput) {
    return this.booking.create(body);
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
