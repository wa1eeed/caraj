import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DriverService, type PhotoInput } from './driver.service';

/** Driver app (wf-04): tasks, start trip, pickup proof, tracking. */
@ApiTags('driver')
@Controller('driver')
export class DriverController {
  constructor(private readonly driver: DriverService) {}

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
}
