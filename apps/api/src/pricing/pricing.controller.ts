import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PricingService, type TransportQuoteInput } from './pricing.service';

/** ProviderPricing rates + the transport quote engine (wf-04). */
@ApiTags('pricing')
@Controller('pricing')
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Get('transport-rates')
  transportRates() {
    return this.pricing.transportRates();
  }

  @Get('storage-rates')
  storageRates() {
    return this.pricing.storageRates();
  }

  @Get('platform-fees')
  platformFees() {
    return this.pricing.platformFees();
  }

  @Post('quote')
  quote(@Body() body: TransportQuoteInput) {
    return this.pricing.quoteTransport(body);
  }
}
