import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { OrderBookingService, type QuoteInput, type CreateOrderInput } from './booking.service';
import { OrderWorkflowService } from './workflow.service';
import { CustomerOrderService } from './customer.service';
import { ProviderCustomerService } from './provider-customer.service';
import { ManualOrderService, type ManualOrderInput } from './manual-order.service';
import { FleetService, type InviteDriverInput, type AcceptInviteInput } from './fleet.service';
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
    private readonly customer: CustomerOrderService,
  ) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.list(service);
  }

  @Get('incoming')
  incoming() {
    return this.orders.incoming();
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

  @Get(':code/cancel-quote')
  cancelQuote(@Param('code') code: string) {
    return this.customer.cancelQuote(code);
  }

  @Post(':code/cancel')
  cancel(@Param('code') code: string, @Body() body: { reason?: string }) {
    return this.customer.cancel(code, body?.reason);
  }

  @Post(':code/reschedule')
  reschedule(@Param('code') code: string, @Body() body: { windowStart?: string; windowEnd?: string }) {
    return this.customer.reschedule(code, body?.windowStart, body?.windowEnd);
  }

  @Get(':code')
  detail(@Param('code') code: string) {
    return this.orders.detail(code);
  }
}

/** Platform-wide order view (AdminOrders) + timer sweeps (cron/BullMQ). */
@ApiTags('admin-orders')
@UseGuards(PlatformGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly workflow: OrderWorkflowService,
  ) {}

  @Get()
  list(@Query('service') service?: string) {
    return this.orders.adminList(service);
  }

  @Post('jobs/expire-offers')
  expireOffers() {
    return this.workflow.expireOverdueOffers();
  }

  @Get(':code')
  detail(@Param('code') code: string) {
    return this.orders.adminDetail(code);
  }
}

/** Provider customer directory (wf-19): list, KPIs and join invitations. */
@ApiTags('provider-customers')
@Controller('provider/customers')
export class ProviderCustomersController {
  constructor(private readonly customers: ProviderCustomerService) {}

  @Get()
  list() {
    return this.customers.list();
  }

  @Get('kpis')
  kpis() {
    return this.customers.kpis();
  }

  @Post(':ref/invite')
  invite(@Param('ref') ref: string) {
    return this.customers.invite(ref);
  }
}

/** Manual order creation (wf-19): consent OTP, CR verify, and create. */
@ApiTags('manual-orders')
@Controller('provider/manual-orders')
export class ManualOrdersController {
  constructor(private readonly manual: ManualOrderService) {}

  @Post('consent/request')
  requestConsent(@Body() body: { phone: string }) {
    return this.manual.requestConsent(body.phone);
  }

  @Post('consent/verify')
  verifyConsent(@Body() body: { challengeId: string; code: string }) {
    return this.manual.verifyConsent(body.challengeId, body.code);
  }

  @Post('cr-verify/:ref')
  verifyCr(@Param('ref') ref: string) {
    return this.manual.verifyCr(ref);
  }

  @Post()
  create(@Body() body: ManualOrderInput) {
    return this.manual.create(body);
  }

  @Post(':code/respond')
  respond(@Param('code') code: string, @Body() body: { accept: boolean }) {
    return this.manual.respond(code, body.accept);
  }
}

/** Provider fleet + driver onboarding (ProviderFleet, wf-25). */
@ApiTags('fleet')
@Controller('provider/fleet')
export class FleetController {
  constructor(private readonly fleet: FleetService) {}

  @Get('drivers')
  drivers() {
    return this.fleet.drivers();
  }

  @Get('invites')
  invites() {
    return this.fleet.invites();
  }

  @Post('invites')
  invite(@Body() body: InviteDriverInput) {
    return this.fleet.invite(body);
  }

  @Post('invites/:id/revoke')
  revoke(@Param('id') id: string) {
    return this.fleet.revokeInvite(id);
  }

  @Post('drivers/:userCode/approve')
  approve(@Param('userCode') userCode: string) {
    return this.fleet.approve(userCode);
  }
}

/** Driver-side invite acceptance (DriverOnboarding, token-authenticated, no provider context). */
@ApiTags('driver-onboarding')
@Controller('driver/onboarding')
export class DriverOnboardingController {
  constructor(private readonly fleet: FleetService) {}

  @Post('accept')
  accept(@Body() body: AcceptInviteInput) {
    return this.fleet.acceptInvite(body);
  }
}
