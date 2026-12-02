import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { NotificationService } from './notification.service';

/** Notifications centre + preferences (wf-21). */
@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  @Get()
  inbox() { return this.notifications.inbox(); }

  @Get('prefs')
  prefs() { return this.notifications.prefs(); }

  @Post('read/:id')
  read(@Param('id') id: string) { return this.notifications.markRead(id); }

  @Post('read-all')
  readAll() { return this.notifications.markAllRead(); }

  @Post('prefs')
  setPref(@Body() body: { event: string; channel: string; enabled: boolean }) { return this.notifications.setPref(body.event, body.channel, body.enabled); }

  @Post('seed-samples')
  seed() { return this.notifications.seedSamples(); }
}
