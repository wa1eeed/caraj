import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OnboardingService, REQUIRED_DOCS, type RegisterInput } from './onboarding.service';

/** Provider onboarding (wf-01) — public applicant side (Register / RegisterStatus). */
@ApiTags('onboarding')
@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get('required-documents')
  requiredDocuments() {
    return REQUIRED_DOCS;
  }

  @Post('register')
  register(@Body() body: RegisterInput) {
    return this.onboarding.register(body);
  }

  @Get('applications/:id')
  application(@Param('id') id: string) {
    return this.onboarding.getApplication(id);
  }

  @Post('applications/:id/documents/:type/presign')
  presign(@Param('id') id: string, @Param('type') type: string, @Body() body: { contentType?: string }) {
    return this.onboarding.presignDoc(id, type, body?.contentType);
  }
}
