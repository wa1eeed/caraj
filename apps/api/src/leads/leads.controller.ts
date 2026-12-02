import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LeadsService, type QuoteRequestInput } from './leads.service';
import { PlatformGuard } from '../tenancy/guards';

/** Public quote-request intake (MarketingPricing, wf-29). No auth. */
@ApiTags('leads')
@Controller('quote-requests')
export class QuoteRequestsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  create(@Body() body: QuoteRequestInput) {
    return this.leads.createQuoteRequest(body);
  }
}

/** Platform sales pipeline (admin-only). */
@ApiTags('admin-leads')
@UseGuards(PlatformGuard)
@Controller('admin/quote-requests')
export class AdminLeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list() {
    return this.leads.list();
  }
}
