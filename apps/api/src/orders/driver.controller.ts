import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DriverService, type PhotoInput } from './driver.service';
import { HandoverService } from './handover.service';

/** Driver app (wf-04): tasks, start trip, pickup proof, tracking, handover. */
@ApiTags('driver')
@Controller('driver')
export class DriverController {
  constructor(
    private readonly driver: DriverService,
    private readonly handover: HandoverService,
  ) {}

  @Get('tasks')
  tasks() {
    return this.driver.tasks();
  }

  @Post('orders/:code/start')
  start(@Param('code') code: string) {
    return this.driver.start(code);
  }

  @Post('orders/:code/pickup')
  pickup(@Param('code') code: string, @Body() body: { photos: PhotoInput[] }) {
    return this.driver.pickup(code, body.photos ?? []);
  }

  @Post('orders/:code/track')
  track(@Param('code') code: string, @Body() body: { lat: number; lng: number; speedKmh?: number; heading?: number }) {
    return this.driver.track(code, body.lat, body.lng, body.speedKmh, body.heading);
  }

  @Post('orders/:code/handover/otp')
  handoverOtp(@Param('code') code: string) {
    return this.handover.requestOtp(code);
  }

  @Post('orders/:code/handover')
  handoverConfirm(@Param('code') code: string, @Body() body: { challengeId: string; otp: string; recipientName: string; signatureFileId?: string }) {
    return this.handover.confirm(code, body.challengeId, body.otp, body.recipientName, body.signatureFileId);
  }
}

/** Public certificate verification (QR → /certificates/:code?t=token). */
@ApiTags('certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly handover: HandoverService) {}

  @Get(':code')
  verify(@Param('code') code: string, @Query('t') token: string) {
    return this.handover.certificate(code, token ?? '');
  }
}
