import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OnboardingService } from './onboarding.service';
import { PlatformGuard } from '../tenancy/guards';

/** Super-admin provider review (wf-01, AdminProviderReview). */
@ApiTags('admin-onboarding')
@UseGuards(PlatformGuard)
@Controller('admin/providers')
export class AdminOnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get()
  list() {
    return this.onboarding.listApplications();
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.onboarding.getApplication(id);
  }

  @Post(':id/documents/:type/review')
  reviewDoc(@Param('id') id: string, @Param('type') type: string, @Body() body: { decision: 'ok' | 'rejected'; note?: string }) {
    return this.onboarding.reviewDocument(id, type, body.decision, body.note);
  }

  @Post(':id/documents/:type/auto-check')
  autoCheck(@Param('id') id: string, @Param('type') type: string) {
    return this.onboarding.runAutoCheck(id, type);
  }

  @Post(':id/decision')
  decide(@Param('id') id: string, @Body() body: { decision: 'approved' | 'changes_requested' | 'rejected'; note?: string }) {
    return this.onboarding.decide(id, body.decision, body.note);
  }
}
