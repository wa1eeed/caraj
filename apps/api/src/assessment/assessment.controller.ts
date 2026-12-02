import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AssessmentService, type AssessmentLineInput } from './assessment.service';

/** Assessment-centre portal (AssessmentPortal, wf-05). */
@ApiTags('assessment')
@Controller('assessment')
export class AssessmentController {
  constructor(private readonly assessment: AssessmentService) {}

  @Get('jobs')
  jobs() {
    return this.assessment.jobs();
  }

  @Get('jobs/:id')
  job(@Param('id') id: string) {
    return this.assessment.job(id);
  }

  @Post('jobs/:id/report')
  saveReport(@Param('id') id: string, @Body() body: { lines: AssessmentLineInput[] }) {
    return this.assessment.saveReport(id, body.lines);
  }

  @Post('jobs/:id/submit')
  submit(@Param('id') id: string) {
    return this.assessment.submit(id);
  }

  @Post('jobs/:id/handover/request')
  requestHandover(@Param('id') id: string) {
    return this.assessment.requestHandoverOtp(id);
  }

  @Post('jobs/:id/handover/confirm')
  confirmHandover(@Param('id') id: string, @Body() body: { challengeId: string; code: string }) {
    return this.assessment.confirmHandover(id, body.challengeId, body.code);
  }
}
