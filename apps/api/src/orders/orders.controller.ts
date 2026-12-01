import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { OrderBookingService, type QuoteInput, type CreateOrderInput } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { PlatformGuard } from '../tenancy/guards';

/** Orders read + booking (wf-04). Powers ClientOrders, AppOrders, TransportOrders,
 *  AdminOrders, the order-detail screens and ClientRequest/AppTransport. */
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly booking: OrderBookingService,
    private readonly workflow: OrderWorkflowService,
  ) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.list(service);
  }

  @Get('fleet/drivers')
  drivers() {
    return this.workflow.drivers();
  }

  @Get('fleet/trucks')
  trucks() {
    return this.workflow.trucks();
  }

  @Post('quote')
  quote(@Body() body: QuoteInput) {
    return this.booking.quote(body);
  }

  @Post()
  create(@Body() body: CreateOrderInput) {
    return this.booking.create(body);
  }

  @Post(':code/accept')
  accept(@Param('code') code: string) {
    return this.workflow.accept(code);
  }

  @Post(':code/decline')
  decline(@Param('code') code: string, @Body() body: { reason?: string }) {
    return this.workflow.decline(code, body?.reason);
  }

  @Post(':code/assign')
  assign(@Param('code') code: string, @Body() body: { driverUserId: string; truckId?: string }) {
    return this.workflow.assign(code, body.driverUserId, body.truckId);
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
