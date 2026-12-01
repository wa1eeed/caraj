import { Module } from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { OnboardingController } from './onboarding.controller';
import { AdminOnboardingController } from './admin-onboarding.controller';
import { EntitlementsModule } from '../entitlements/entitlements.module';

@Module({
  imports: [EntitlementsModule],
  providers: [OnboardingService],
  controllers: [OnboardingController, AdminOnboardingController],
})
export class OnboardingModule {}
