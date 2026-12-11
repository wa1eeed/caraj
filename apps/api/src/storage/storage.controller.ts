import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { StorageService, FEATURE_LIBRARY, type StorageQuoteInput, type StorageBookInput } from './storage.service';
import { IntakeService, CHECKLIST, INTAKE_ANGLES, type IntakeInput } from './intake.service';
import { ExitService, type ExitRequestInput } from './exit.service';
import { RenewalService } from './renewal.service';
import { PlatformGuard } from '../tenancy/guards';

/** Storage booking + intake + exits (wf-06/07). */
@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(
    private readonly storage: StorageService,
    private readonly intake: IntakeService,
    private readonly exit: ExitService,
    private readonly renewals: RenewalService,
  ) {}

  @Get('exits')
  exits() {
    return this.exit.exits();
  }

  @Get('billing')
  billing() {
    return this.exit.monthlyBilling();
  }

  @Post('orders/:code/exit')
  requestExit(@Param('code') code: string, @Body() body: ExitRequestInput) {
    return this.exit.requestExit(code, body);
  }

  @Post('exits/:id/prepare')
  prepare(@Param('id') id: string) {
    return this.exit.prepare(id);
  }

  @Post('exits/:id/otp')
  exitOtp(@Param('id') id: string) {
    return this.exit.exitOtp(id);
  }

  @Post('exits/:id/confirm')
  confirmExit(@Param('id') id: string, @Body() body: { challengeId: string; otp: string; recipientName: string }) {
    return this.exit.confirmExit(id, body.challengeId, body.otp, body.recipientName);
  }

  @Get('intake/pending')
  pending() {
    return this.intake.pending();
  }

  @Get('intake/meta')
  intakeMeta() {
    return { checklist: CHECKLIST, angles: INTAKE_ANGLES };
  }

  @Get('bays')
  bays() {
    return this.intake.bays();
  }

  @Get('stored')
  stored() {
    return this.intake.stored();
  }

  @Post('bays')
  createBay(@Body() body: { code?: string; zone?: string; covered?: boolean }) {
    return this.intake.createBay(body);
  }

  @Post('intake/:code')
  doIntake(@Param('code') code: string, @Body() body: IntakeInput) {
    return this.intake.intake(code, body);
  }

  @Get('features')
  features() {
    return FEATURE_LIBRARY;
  }

  @Get('packages')
  packages(@Query('provider') provider?: string) {
    return this.storage.packages(provider);
  }

  @Get('my-packages')
  myPackages() {
    return this.storage.myPackages();
  }

  @Post('quote')
  quote(@Body() body: StorageQuoteInput) {
    return this.storage.quote(body);
  }

  @Post('book')
  book(@Body() body: StorageBookInput) {
    return this.storage.book(body);
  }

  @Get('orders/:code')
  storageDetail(@Param('code') code: string) {
    return this.storage.storageDetail(code);
  }

  @Post('orders/:code/extend')
  extend(@Param('code') code: string, @Body() body: { addQty: number }) {
    return this.storage.extend(code, body.addQty);
  }

  @Get('orders/:code/arrears')
  arrears(@Param('code') code: string) {
    return this.renewals.outstanding(code);
  }

  @Post('orders/:code/settle')
  settle(@Param('code') code: string) {
    return this.renewals.settle(code);
  }
}

/** Storage dunning sweep (wf-24) — BullMQ/cron job logic, platform-guarded. */
@ApiTags('admin-storage')
@UseGuards(PlatformGuard)
@Controller('admin/storage')
export class AdminStorageController {
  constructor(private readonly renewals: RenewalService) {}

  @Post('jobs/run-renewals')
  runRenewals(@Body() body: { today?: string }) {
    return this.renewals.runRenewals(body?.today);
  }
}
