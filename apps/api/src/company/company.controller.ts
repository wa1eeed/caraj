import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CompanyService, type BulkRowInput } from './company.service';

/** Company scale (wf-15): cost centres, approvals, bulk, reports. */
@ApiTags('company')
@Controller('company')
export class CompanyController {
  constructor(private readonly company: CompanyService) {}

  @Get('cost-centres')
  costCentres() {
    return this.company.costCentres();
  }

  @Post('cost-centres')
  createCostCentre(@Body() body: { name: string; budgetMinor?: number }) {
    return this.company.createCostCentre(body.name, body.budgetMinor);
  }

  @Get('approvals')
  approvals() {
    return this.company.approvals();
  }

  @Post('approvals/:id/decide')
  decide(@Param('id') id: string, @Body() body: { decision: 'approved' | 'rejected'; note?: string }) {
    return this.company.decideApproval(id, body.decision, body.note);
  }

  @Get('bulk')
  bulk() {
    return this.company.bulkBatches();
  }

  @Post('bulk')
  createBulk(@Body() body: { service: string; title: string; rows: BulkRowInput[] }) {
    return this.company.createBulk(body.service, body.title, body.rows);
  }

  @Get('reports')
  reports() {
    return this.company.reports();
  }
}
