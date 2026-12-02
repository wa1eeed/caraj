import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { InvoiceService } from './invoice.service';

/** Checkout, wallet, payments and invoices (wf-14, wf-22, wf-28). */
@ApiTags('money')
@Controller('money')
export class MoneyController {
  constructor(
    private readonly payments: PaymentService,
    private readonly invoices: InvoiceService,
  ) {}

  @Get('invoices')
  invoiceList(@Query('role') role?: 'buyer' | 'issuer') {
    return this.invoices.invoices(role ?? 'buyer');
  }

  @Get('invoices/:code')
  invoice(@Param('code') code: string) {
    return this.invoices.invoice(code);
  }

  @Post('invoices/issue/:code')
  issue(@Param('code') code: string) {
    return this.invoices.issueForOrder(code);
  }

  @Post('checkout/:code')
  checkout(@Param('code') code: string, @Body() body: { method?: 'card' | 'wallet' | 'applepay'; walletPartMinor?: number }) {
    return this.payments.checkout(code, body?.method, body?.walletPartMinor ?? 0);
  }

  @Get('wallet')
  wallet() {
    return this.payments.wallet();
  }

  @Post('wallet/topup')
  topUp(@Body() body: { amountMinor: number; method?: 'card' | 'applepay' }) {
    return this.payments.topUp(body.amountMinor, body.method);
  }
}
