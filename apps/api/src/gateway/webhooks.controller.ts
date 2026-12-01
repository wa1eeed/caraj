import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { GatewayService } from './gateway.service';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly gateway: GatewayService) {}

  /** Vendor webhooks. Verified, stored raw, processed exactly once (docs/07). */
  @Post(':vendor')
  async receive(@Param('vendor') vendor: string, @Body() body: Record<string, unknown>, @Req() req: Request) {
    const headers = req.headers as Record<string, string>;
    const { stored, verdict } = await this.gateway.ingestWebhook(vendor, headers, body ?? {});
    return { received: true, stored, type: verdict.type, signatureOk: verdict.ok };
  }
}
