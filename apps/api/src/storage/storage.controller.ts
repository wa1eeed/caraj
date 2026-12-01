import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { StorageService, FEATURE_LIBRARY, type StorageQuoteInput, type StorageBookInput } from './storage.service';
import { IntakeService, CHECKLIST, INTAKE_ANGLES, type IntakeInput } from './intake.service';

/** Storage booking + intake (wf-06). */
@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(
    private readonly storage: StorageService,
    private readonly intake: IntakeService,
  ) {}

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
}
