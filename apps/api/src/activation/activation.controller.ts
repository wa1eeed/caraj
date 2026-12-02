import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ActivationService } from './activation.service';
import { PlatformGuard } from '../tenancy/guards';

/** Provider licensed-module activation (AuctionActivation, wf-08). */
@ApiTags('activation')
@Controller('activation')
export class ActivationController {
  constructor(private readonly activation: ActivationService) {}

  @Get()
  get(@Query('module') module: string) {
    return this.activation.get(module);
  }

  @Post('checklist')
  save(@Body() body: { module: string; items: Record<string, boolean> }) {
    return this.activation.saveChecklist(body.module, body.items);
  }

  @Post('submit')
  submit(@Body() body: { module: string }) {
    return this.activation.submit(body.module);
  }
}

/** Platform review of activation requests (AdminAuctions → طلبات التفعيل). */
@ApiTags('admin-activation')
@UseGuards(PlatformGuard)
@Controller('admin/activation')
export class AdminActivationController {
  constructor(private readonly activation: ActivationService) {}

  @Get('requests')
  pending() {
    return this.activation.adminPending();
  }

  @Post('requests/:id/review')
  review(@Param('id') id: string, @Body() body: { decision: 'approve' | 'changes' | 'reject'; note?: string }) {
    return this.activation.review(id, body.decision, body.note);
  }
}
